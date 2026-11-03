# A.P YOGA Space

무료 공간 대관 MVP입니다. 공개 랜딩·대관 신청과 `/admin` 대관 운영·수업 콘텐츠 관리를 포함하며, 기존 수업 예약/CRM은 연결하지 않습니다. 관리자는 `/admin`의 `수업 관리`에서 공개 주간 시간표와 수업 소개를 추가·수정·삭제할 수 있습니다. 시간표 사진을 올리면 분석 결과를 먼저 편집할 수 있으며, 확인 후 저장된 전체 시간표를 한 번에 교체할 수 있습니다.

홈페이지와 공간 대관의 운영 기준 저장소입니다. 운영 구조, 데이터 위치, 이전 프로젝트에서 옮겨온 자료는 [프로젝트 인계 문서](docs/operations/project-handoff-2026-11-03.md)를 확인하세요.

## Development requirements

Use a Node.js version compatible with `package.json` and the dependency versions
in `package-lock.json`. Run `npm ci` to install the locked dependencies.

The `wrangler.toml` database ID identifies the existing `ap-yoga-space` D1
database. Do not replace it when working with the current production service.

## Preview-first release runbook

The provisioning steps below are historical guidance for a new, isolated
environment. The current `wrangler.toml` contains production routes, so
`npm run deploy` can deploy to the live site. Do not run the provisioning or
deployment commands against the existing service without a separate release plan.

This project deliberately ships no credentials. Copy `.dev.vars.example` to a private `.dev.vars` for local development and fill the values only there. Never put an API key, password, or password hash in Git, `wrangler.toml`, browser code, or a support message.

1. Install dependencies and validate the production bundle:

   ```sh
   npm ci
   npm run test -- --run
   npm run build
   npm run contract:smoke
   ```

2. Create the isolated D1 database. This must be a new database for `ap-yoga-space`; do not point it at the legacy reservation service.

   ```sh
   npx wrangler d1 create ap-yoga-space
   ```

   Replace only the placeholder `database_id` in `wrangler.toml` with the returned UUID, then apply migrations:

   ```sh
   npx wrangler d1 migrations apply ap-yoga-space --remote
   ```

3. Set server-only secrets interactively. Enter each value only when Wrangler prompts; do not save values in shell history or source files. Admin access is a deliberately simple single-ID and password login (`ADMIN_USERNAME` may be `admin`). Set `ADMIN_PASSWORD` to the password you will type at `/admin` (up to 14 characters). There is no registration, recovery, MFA, or browser-stored credential.

   ```sh
   npx wrangler secret put RESEND_API_KEY
   npx wrangler secret put ADMIN_USERNAME
   npx wrangler secret put ADMIN_PASSWORD
   npx wrangler secret put TURNSTILE_SECRET_KEY
   npx wrangler secret put OPENAI_API_KEY
   ```

   Verify the Resend sender domain before using `EMAIL_FROM`. Create a Cloudflare Turnstile widget for `apyoga.co.kr` and put its public site key in `PUBLIC_TURNSTILE_SITE_KEY` (a Worker var, not a secret). `ADMIN_NOTIFICATION_EMAIL` is configured as `apyoga.app@gmail.com`; confirm it is the intended notification mailbox.

4. Deploy to the Workers preview URL first, then check the actual flow there: submit a future rental request → confirm the D1 booking and email-delivery records → sign in at `/admin` → approve it → confirm that time slot appears unavailable. Do not test with a real customer address without permission.

   ```sh
   npm run deploy
   ```

5. Only after the preview flow is successful, attach `apyoga.co.kr` and `www.apyoga.co.kr` in Cloudflare. Do not change `api.apyoga.co.kr`; it remains assigned to the legacy service. Record the prior DNS/Worker route before switching.

### Rollback

If the preview or custom-domain release fails, remove only the new `apyoga.co.kr` and `www.apyoga.co.kr` Worker routes/custom domains and restore their recorded prior targets. Do not delete the D1 database, do not edit `api.apyoga.co.kr`, and do not modify the legacy reservation application. The deployed Worker version can be rolled back in the Cloudflare dashboard after the domain route is returned to its previous target.

### Required Cloudflare edge protections before custom-domain release

In Cloudflare Dashboard → Security → WAF → Rate limiting rules, create these two rules for the new Worker hostnames. Do not apply either rule to `api.apyoga.co.kr`.

1. Match `http.request.uri.path eq "/api/space/bookings" and http.request.method eq "POST"`; rate-limit by IP to 5 requests per minute and block for 10 minutes.
2. Match `http.request.uri.path eq "/api/admin/login" and http.request.method eq "POST"`; rate-limit by IP to 10 requests per 10 minutes and block for 30 minutes.

Keep Cloudflare Managed Rules enabled. Turnstile is verified server-side for every public booking whenever `TURNSTILE_SECRET_KEY` is configured; a missing, failed, or unverifiable token is rejected.
