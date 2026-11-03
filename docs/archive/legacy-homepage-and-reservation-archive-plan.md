# A.P YOGA 홈페이지 분리 및 예약 시스템 아카이브 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 기존 예약 시스템을 원격 Git 브랜치로 안전하게 보존하고, 별도 정적 홈페이지를 기존 A.P YOGA 도메인에 배포한다.

**Architecture:** `APyoga_app`은 예약·CRM·모바일 앱을 포함한 아카이브 저장소로 유지한다. `apyoga_space`는 React, TypeScript, Tailwind CSS와 Cloudflare Pages만 사용하는 독립 단일 페이지이며 API, D1, 인증, 예약 기능을 포함하지 않는다. 도메인은 새 Pages 프로젝트의 검증이 끝난 뒤에만 전환한다.

**Tech Stack:** Git/GitHub, React 19, TypeScript, Vite, Tailwind CSS 3, Cloudflare Pages, Wrangler 4.

## Global Constraints

- `APyoga_app`의 기존 브랜치, D1 데이터베이스, Pages 프로젝트, Secret, 예약자 데이터를 삭제하거나 초기화하지 않는다.
- 현재 로컬 최신 커밋과 `APyoga_app/docs/audits/`를 `archive/reservation-system-2026-07-26`에 포함한다.
- 홈페이지는 `/Users/taejun-yun/Documents/Codex/apyoga_space`에서만 구현한다.
- 홈페이지에는 예약, 로그인, 관리자, D1, R2 관리 API, Turnstile, Resend, 결제, 문자 또는 카카오 알림을 구현하지 않는다.
- 공개 연락처는 확인된 `apyoga.app@gmail.com`만 사용한다. 주소·전화번호·인스타그램 URL처럼 확인되지 않은 정보는 만들어내지 않고 안내 문구로 대체한다.
- 운영 도메인은 `apyoga.co.kr`, `www.apyoga.co.kr`만 새 홈페이지로 전환한다. `api.apyoga.co.kr`과 기존 예약 Pages 프로젝트는 보존한다.
- 모든 Git 커밋은 대상 저장소에만 만들고, `APyoga_app`의 다른 작업 브랜치를 강제로 변경하지 않는다.

---

## File Structure

### Reservation archive (`/Users/taejun-yun/Documents/Codex/APyoga_app`)

- `docs/audits/2026-07-10-public-home/*.png`: 현재 작업 트리에만 있는 감사 자료이며 아카이브 커밋에 포함한다.
- `docs/archive/2026-07-26-reservation-system-handoff.md`: 저장소의 목적, 브랜치, Cloudflare 리소스 보존 원칙과 복구 절차를 기록한다.

### Homepage (`/Users/taejun-yun/Documents/Codex/apyoga_space`)

- `src/content/siteContent.ts`: 공개 문구, 이미지 메타데이터, 확정된 문의 이메일만 가진 단일 콘텐츠 원본.
- `src/components/Header.tsx`: 브랜드와 섹션 내비게이션.
- `src/components/Hero.tsx`: 대표 이미지와 이메일 문의 CTA.
- `src/components/SectionHeading.tsx`: 반복 섹션 제목 UI.
- `src/components/Gallery.tsx`: 접근 가능한 사진 갤러리와 이미지 확대 대화상자.
- `src/components/ContactCta.tsx`: 재사용 가능한 `mailto:` 문의 CTA.
- `src/components/Footer.tsx`: 저작권·문의 이메일.
- `src/App.tsx`: 소개, 공간, 갤러리, 이용 안내, 문의 섹션 조립.
- `src/styles.css`: 색상 토큰, 반응형 레이아웃, 포커스 스타일, 모달 스타일.
- `public/images/*`: 기존 `APyoga_app/source`에서 공개 사용이 승인된 공간 사진과 워드마크의 복사본.
- `public/_headers`: 정적 보안 헤더와 API 연결 제한.
- `scripts/homepage-contract-smoke.mjs`: 예약 관련 코드가 홈페이지 결과물에 섞이지 않았는지 검증한다.
- `wrangler.toml`: Pages 프로젝트명과 `dist` 배포 결과물만 정의한다.
- `README.md`: 로컬 실행, 검증, 미리보기 배포, 도메인 전환 체크리스트.

### Task 1: 예약 시스템 최신 상태를 아카이브 브랜치로 보존

**Files:**
- Create: `docs/archive/2026-07-26-reservation-system-handoff.md`
- Modify: `docs/audits/2026-07-10-public-home/*.png` (Git 추적 추가만 수행)

**Interfaces:**
- Consumes: 현재 `codex/design-ux-consistency-fixes`의 HEAD와 추적되지 않은 `docs/audits/`.
- Produces: 원격 브랜치 `origin/archive/reservation-system-2026-07-26` 및 복구 절차 문서.

- [ ] **Step 1: 아카이브에 넣을 변경만 확인한다**

Run: `git -C /Users/taejun-yun/Documents/Codex/APyoga_app status --short`

Expected: `docs/audits/`만 추적되지 않은 상태이며, 이미 커밋된 설계 문서 외의 변경 파일은 없다.

- [ ] **Step 2: 아카이브 인계 문서를 작성한다**

Create `docs/archive/2026-07-26-reservation-system-handoff.md` with:

```markdown
# 예약 시스템 아카이브 인계

기준 브랜치: `archive/reservation-system-2026-07-26`

이 저장소는 A.P YOGA의 기존 예약·회원관리·CRM·Capacitor 앱을 보존한다. 공개 홈페이지는 별도 `apyoga_space` 저장소에서 운영한다.

보존 대상은 Cloudflare Pages 프로젝트 `ap-yoga-reservation-crm`, D1 데이터베이스 `ap-yoga-reservation-crm`, `api.apyoga.co.kr` 연결 및 기존 Secret이다. 이 문서와 브랜치를 만들 때 해당 리소스는 변경하거나 삭제하지 않았다.

복구가 필요하면 이 브랜치를 새 작업 브랜치로 체크아웃하고, `web-pwa-legacy`에서 `npm ci`, `npm run typecheck`, `npm run build` 순서로 검증한다. 도메인을 되돌려야 할 때는 Cloudflare Pages의 기존 프로젝트에 `apyoga.co.kr`과 `www.apyoga.co.kr` 사용자 도메인을 다시 연결한 뒤 HTTPS 응답과 `/api/health`를 확인한다.
```

- [ ] **Step 3: 아카이브 변경을 커밋한다**

Run:

```bash
git -C /Users/taejun-yun/Documents/Codex/APyoga_app add docs/audits docs/archive/2026-07-26-reservation-system-handoff.md
git -C /Users/taejun-yun/Documents/Codex/APyoga_app diff --cached --check
git -C /Users/taejun-yun/Documents/Codex/APyoga_app commit -m "예약 시스템 아카이브 기준 저장"
```

Expected: 감사 이미지와 인계 문서만 포함한 새 커밋이 생성된다.

- [ ] **Step 4: 보존 브랜치를 만들고 원격에 푸시한다**

Run:

```bash
git -C /Users/taejun-yun/Documents/Codex/APyoga_app branch archive/reservation-system-2026-07-26
git -C /Users/taejun-yun/Documents/Codex/APyoga_app push origin archive/reservation-system-2026-07-26
git -C /Users/taejun-yun/Documents/Codex/APyoga_app ls-remote --heads origin archive/reservation-system-2026-07-26
```

Expected: 마지막 명령이 아카이브 브랜치의 커밋 SHA와 ref를 한 줄 출력한다.

- [ ] **Step 5: 아카이브 브랜치 내용을 검증한다**

Run:

```bash
git -C /Users/taejun-yun/Documents/Codex/APyoga_app ls-tree -r --name-only archive/reservation-system-2026-07-26 -- docs/audits docs/archive/2026-07-26-reservation-system-handoff.md
git -C /Users/taejun-yun/Documents/Codex/APyoga_app status --short
```

Expected: 감사 이미지·인계 문서가 보이고, 작업 트리는 깨끗하다.

### Task 2: 독립 홈페이지 프로젝트와 배포 경계를 만든다

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vite.config.ts`
- Create: `tailwind.config.ts`
- Create: `postcss.config.js`
- Create: `index.html`
- Create: `src/main.tsx`
- Create: `src/styles.css`
- Create: `wrangler.toml`
- Create: `public/_headers`
- Create: `.gitignore`

**Interfaces:**
- Consumes: Node.js 20+, npm, Wrangler 인증.
- Produces: `npm run build`가 `dist/`를 만들고 `npm run cf:deploy`가 `ap-yoga-space` Pages 프로젝트에 정적 파일만 배포한다.

- [ ] **Step 1: Vite React TypeScript 프로젝트를 초기화한다**

Run:

```bash
cd /Users/taejun-yun/Documents/Codex/apyoga_space
npm create vite@latest . -- --template react-ts
npm install
npm install -D tailwindcss@3.4.17 postcss autoprefixer wrangler@4
npx tailwindcss init -p
git init
```

Expected: `src/main.tsx`, `src/App.tsx`, `tailwind.config.js`, `postcss.config.js`가 생성되고 Git 저장소가 초기화된다.

- [ ] **Step 2: 테스트가 먼저 실패하도록 배포 경계 검사기를 만든다**

Create `scripts/homepage-contract-smoke.mjs` with:

```js
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const packageJson = readFileSync(resolve(root, "package.json"), "utf8");
const wrangler = readFileSync(resolve(root, "wrangler.toml"), "utf8");
const source = readFileSync(resolve(root, "src/App.tsx"), "utf8");

for (const blocked of ["d1", "turnstile", "resend", "booking", "/admin", "/api/"]) {
  if (source.toLowerCase().includes(blocked)) throw new Error(`Homepage must not contain ${blocked}`);
}
if (!packageJson.includes('"build"')) throw new Error("build script is required");
if (!wrangler.includes("pages_build_output_dir = \"dist\"")) throw new Error("Pages output must be dist");
console.log("homepage contract smoke passed");
```

Add `"smoke:homepage": "node scripts/homepage-contract-smoke.mjs"` to `package.json` scripts, then run `npm run smoke:homepage`.

Expected: FAIL because `wrangler.toml` and the final `App.tsx` do not yet exist.

- [ ] **Step 3: Cloudflare Pages-only configuration을 구현한다**

Set `wrangler.toml` to:

```toml
name = "ap-yoga-space"
compatibility_date = "2026-07-26"
pages_build_output_dir = "dist"
```

Set `public/_headers` to:

```text
/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: DENY
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; connect-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
```

Replace `src/main.tsx` with:

```tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode><App /></StrictMode>,
);
```

Configure `tailwind.config.ts` with `content: ["./index.html", "./src/**/*.{ts,tsx}"]` and import `@tailwind base`, `@tailwind components`, and `@tailwind utilities` at the start of `src/styles.css`.

- [ ] **Step 4: 검사와 빌드를 통과시킨다**

Run:

```bash
npm run smoke:homepage
npm run build
```

Expected: smoke test prints `homepage contract smoke passed`; Vite finishes with `✓ built` and no API bundle is created.

- [ ] **Step 5: 초기 프로젝트를 커밋한다**

Run:

```bash
git add .gitignore index.html package.json package-lock.json postcss.config.js public/_headers scripts src/main.tsx src/styles.css tailwind.config.ts tsconfig.json vite.config.ts wrangler.toml
git commit -m "홈페이지 정적 배포 기반 구성"
```

Expected: Git history contains a homepage-only scaffold commit.

### Task 3: 공개 콘텐츠·자산과 단일 페이지 레이아웃을 구현한다

**Files:**
- Create: `src/content/siteContent.ts`
- Create: `src/components/Header.tsx`
- Create: `src/components/Hero.tsx`
- Create: `src/components/SectionHeading.tsx`
- Create: `src/components/Gallery.tsx`
- Create: `src/components/ContactCta.tsx`
- Create: `src/components/Footer.tsx`
- Modify: `src/App.tsx`
- Modify: `src/styles.css`
- Create: `public/images/apyoga-logo-wordmark.svg`
- Create: `public/images/space-01.jpeg` through `public/images/space-06.jpeg`

**Interfaces:**
- Consumes: `SiteContent` in `src/content/siteContent.ts` and copied public assets.
- Produces: `App` renders `#about`, `#space`, `#gallery`, `#guide`, `#contact` and every inquiry CTA uses the same `mailto:` URL.

- [ ] **Step 1: 콘텐츠 계약을 검증하는 실패 테스트를 작성한다**

Append to `scripts/homepage-contract-smoke.mjs`:

```js
for (const requiredId of ["about", "space", "gallery", "guide", "contact"]) {
  if (!source.includes(`id=\"${requiredId}\"`)) throw new Error(`Missing ${requiredId} section`);
}
if (!source.includes("mailto:apyoga.app@gmail.com")) throw new Error("Verified contact email is required");
if (source.includes("예약하기")) throw new Error("Reservation CTA must not be published");
```

Run: `npm run smoke:homepage`

Expected: FAIL because the sections and contact CTA are not implemented.

- [ ] **Step 2: 단일 콘텐츠 원본을 구현한다**

Create `src/content/siteContent.ts` with this exported contract:

```ts
export type GalleryImage = { src: string; alt: string };

export const siteContent = {
  brand: "A.P YOGA",
  tagline: "A quiet space for movement, gathering and practice.",
  contactEmail: "apyoga.app@gmail.com",
  gallery: [
    { src: "/images/space-01.jpeg", alt: "자연광이 드는 A.P YOGA 수련 공간" },
    { src: "/images/space-02.jpeg", alt: "정돈된 요가 매트가 있는 공간" },
    { src: "/images/space-03.jpeg", alt: "창가와 나무 바닥이 보이는 수련실" },
    { src: "/images/space-04.jpeg", alt: "차분한 조명 아래의 A.P YOGA 공간" },
    { src: "/images/space-05.jpeg", alt: "공간의 휴식과 대기 영역" },
    { src: "/images/space-06.jpeg", alt: "A.P YOGA 공간의 또 다른 풍경" },
  ] satisfies GalleryImage[],
  facilities: ["요가 매트와 기본 수련 도구", "조용한 소규모 모임 환경", "편안한 준비와 정리를 위한 여백"],
  notes: ["이용 가능 여부와 세부 조건은 문의로 확인해 주세요.", "공간을 아끼는 마음으로 준비와 정리 시간을 지켜 주세요.", "대관 확정은 개별 안내 후 결정됩니다."],
} as const;
```

- [ ] **Step 3: 재사용 가능한 섹션과 갤러리를 구현한다**

Implement these signatures:

```tsx
export function SectionHeading({ eyebrow, title, body }: { eyebrow: string; title: string; body?: string }) { /* semantic heading */ }
export function ContactCta({ label = "대관 문의" }: { label?: string }) { /* anchor href="mailto:apyoga.app@gmail.com" */ }
export function Gallery({ images }: { images: GalleryImage[] }) { /* button opens one selected <dialog> image */ }
```

`Gallery` must put each image inside a named `button`, close the dialog with a visible `닫기` button and restore focus by relying on the native `<dialog>` close behavior. Every image must preserve its content-provided `alt` text.

- [ ] **Step 4: App을 페이지 조립 전용으로 구현한다**

Replace `src/App.tsx` with a component that imports `siteContent` and the six page components, renders a skip link, and declares exactly these sections:

```tsx
<section id="about" aria-labelledby="about-title">...</section>
<section id="space" aria-labelledby="space-title">...</section>
<section id="gallery" aria-labelledby="gallery-title">...</section>
<section id="guide" aria-labelledby="guide-title">...</section>
<section id="contact" aria-labelledby="contact-title">...</section>
```

The hero primary CTA and the contact section CTA both call `<ContactCta />`; do not add a booking route, form, calendar, or navigation item.

- [ ] **Step 5: 승인된 공개 자산을 복사하고 스타일을 구현한다**

Copy only the wordmark and six selected public space photos from `/Users/taejun-yun/Documents/Codex/APyoga_app/source/` to `public/images/`, renaming photographs to the six `space-0N.jpeg` names declared above. Implement these CSS tokens in `src/styles.css`:

```css
:root {
  --background: #f3efe6;
  --surface: #ebe4d8;
  --text: #29251f;
  --muted: #7d7469;
  --border: #b8ad9e;
  --accent: #6e5b43;
}
```

Use a one-column layout below `768px`, a `min(1200px, calc(100% - 48px))` content width above it, visible `:focus-visible` outlines, a minimum 44px control target, and `@media (prefers-reduced-motion: reduce)` to disable nonessential transitions. Do not use a carousel, automatic motion, rounded-card-heavy design, or heavy shadows.

- [ ] **Step 6: 콘텐츠 계약과 빌드를 통과시킨다**

Run:

```bash
npm run smoke:homepage
npm run build
```

Expected: smoke test passes; the built HTML and JavaScript contain no booking, admin, D1, Turnstile or Resend integration.

- [ ] **Step 7: 랜딩 페이지 구현을 커밋한다**

Run:

```bash
git add public/images src/App.tsx src/components src/content src/styles.css scripts/homepage-contract-smoke.mjs
git commit -m "A.P YOGA 공간 소개 홈페이지 구현"
```

Expected: homepage content and approved assets are committed independently of the archive repository.

### Task 4: 운영 문서와 Cloudflare 미리보기 배포를 준비한다

**Files:**
- Create: `README.md`
- Modify: `package.json`
- Modify: `scripts/homepage-contract-smoke.mjs`

**Interfaces:**
- Consumes: `npm run build`, `wrangler.toml`, Cloudflare login.
- Produces: `npm run cf:deploy` preview deployment and a written manual domain-change checklist.

- [ ] **Step 1: 배포 스크립트 계약을 먼저 검증한다**

Append to `scripts/homepage-contract-smoke.mjs`:

```js
if (!packageJson.includes('"cf:deploy"')) throw new Error("Cloudflare deployment script is required");
if (!packageJson.includes("wrangler pages deploy dist --project-name ap-yoga-space")) {
  throw new Error("Deployment must target only ap-yoga-space");
}
```

Run: `npm run smoke:homepage`

Expected: FAIL until the deploy script exists.

- [ ] **Step 2: Pages preview deployment script를 추가한다**

Add this package script:

```json
"cf:deploy": "npm run build && wrangler pages deploy dist --project-name ap-yoga-space"
```

The command must not contain `d1`, `secret`, `api.apyoga.co.kr`, or `ap-yoga-reservation-crm`.

- [ ] **Step 3: 운영 README를 작성한다**

Create `README.md` with the following sections and exact commands:

```markdown
# A.P YOGA Space Homepage

## Local development

```sh
npm install
npm run dev
```

## Verification

```sh
npm run smoke:homepage
npm run build
```

## Preview deployment

```sh
npm run cf:deploy
```

Confirm the generated `pages.dev` URL on a desktop and a mobile viewport. Verify that all inquiry links open `mailto:apyoga.app@gmail.com`, images have useful alt text, keyboard focus is visible, and no reservation, login, admin, or API URL is present.

## Production domain change

1. Record the existing custom-domain bindings for `ap-yoga-reservation-crm`.
2. Add `apyoga.co.kr` and `www.apyoga.co.kr` to Cloudflare Pages project `ap-yoga-space`.
3. Remove those two bindings from `ap-yoga-reservation-crm` only after the new project is ready.
4. Do not change `api.apyoga.co.kr`, D1, secrets, or the reservation Pages project.
5. Check `https://apyoga.co.kr/`, `https://www.apyoga.co.kr/`, and representative old routes such as `/member/login`, `/admin/dashboard`, and `/api/health`; they must not expose the reservation app from the public homepage domain.
6. If the new site fails, reconnect the two domains to `ap-yoga-reservation-crm`; do not delete either Pages project.
```
```

- [ ] **Step 4: 배포 경계 검사를 통과시킨다**

Run:

```bash
npm run smoke:homepage
npm run build
```

Expected: both commands pass and `dist/` is deployable by Cloudflare Pages.

- [ ] **Step 5: 운영 준비를 커밋한다**

Run:

```bash
git add README.md package.json package-lock.json scripts/homepage-contract-smoke.mjs
git commit -m "홈페이지 Cloudflare 배포 안내 추가"
```

Expected: the project documents a reversible, manual domain switch.

### Task 5: Cloudflare 미리보기와 운영 도메인 전환을 검증한다

**Files:**
- Modify: `README.md` only if the actual Pages preview URL or operational caveat must be recorded.

**Interfaces:**
- Consumes: a successful `npm run cf:deploy`, Cloudflare Pages dashboard access for custom-domain changes.
- Produces: `apyoga.co.kr` and `www.apyoga.co.kr` serving the static homepage; the old reservation resources remain intact.

- [ ] **Step 1: 배포 전 로컬 검증을 실행한다**

Run:

```bash
cd /Users/taejun-yun/Documents/Codex/apyoga_space
npm run smoke:homepage
npm run build
git diff --check
```

Expected: all commands exit with code 0.

- [ ] **Step 2: 새 Pages 프로젝트에 미리보기 배포한다**

Run: `npm run cf:deploy`

Expected: Wrangler returns a unique `*.pages.dev` deployment URL for `ap-yoga-space`.

- [ ] **Step 3: 미리보기 URL을 검증한다**

Run, substituting the Wrangler result for `<preview-url>`:

```bash
curl -fsSI <preview-url>
curl -fsS <preview-url> | rg -i "예약하기|/admin|/api/|turnstile|resend|d1" && exit 1 || true
```

Expected: HTTPS response is successful; the second command prints no prohibited public feature string.

- [ ] **Step 4: Cloudflare dashboard에서 두 공개 도메인을 전환한다**

In Pages custom-domain settings, first ensure `ap-yoga-space` is healthy, then remove `apyoga.co.kr` and `www.apyoga.co.kr` from `ap-yoga-reservation-crm` and add them to `ap-yoga-space`. Do not change `api.apyoga.co.kr`.

Expected: both domains become Active on the new Pages project. This is a manual control-plane action; record its timestamp in the release notes.

- [ ] **Step 5: 운영 도메인과 보존 리소스를 확인한다**

Run:

```bash
curl -fsSI https://apyoga.co.kr/
curl -fsSI https://www.apyoga.co.kr/
curl -fsSI https://apyoga.co.kr/member/login
curl -fsSI https://apyoga.co.kr/admin/dashboard
curl -fsSI https://apyoga.co.kr/api/health
```

Expected: root domains return the static homepage. Legacy reservation routes do not return the reservation application. Any old API host behavior is left untouched because `api.apyoga.co.kr` was not modified.

- [ ] **Step 6: release verification을 커밋하고 원격에 푸시한다**

Add the actual preview URL, date, and the verified domain status to `README.md`, then run:

```bash
git add README.md
git commit -m "홈페이지 운영 전환 검증 기록"
git branch -M main
git remote add origin <new-homepage-repository-url>
git push -u origin main
```

Expected: homepage source and verification record are remotely preserved. Never replace an existing remote without first verifying its URL.

## Plan Self-Review

- Spec coverage: Task 1 preserves the reservation code, audit material and recovery route; Tasks 2–3 provide the independent static React/Tailwind homepage; Task 4 documents Cloudflare preview and reversible domain switching; Task 5 verifies the new public result and preserves the old API/data infrastructure.
- Intentional omissions: the approved MVP has no booking, admin, data, authentication, email or bot-protection feature. These omissions are tested by the homepage contract smoke script.
- Operational boundary: `api.apyoga.co.kr` may continue to point at the archived reservation backend. It is not linked from the public homepage and is explicitly not touched by the user-domain switch.
- Contact data: this plan uses only the email present in the existing project, `apyoga.app@gmail.com`; the implementation must not invent a street address, telephone number or social account.
