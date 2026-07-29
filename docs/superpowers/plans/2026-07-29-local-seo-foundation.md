# A.P YOGA 지역 SEO 기반 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 네이버와 구글이 A.P YOGA 공개 랜딩을 광주 동구의 요가 스튜디오로 정확히 수집하도록 검색 메타데이터, 지역 정보, 크롤링 규칙을 제공한다.

**Architecture:** Vite의 정적 `index.html`은 모든 크롤러가 자바스크립트 실행 전 읽는 title·description·canonical·공유 태그·JSON-LD를 제공한다. Worker는 비공개 SPA 경로와 API 응답에 `X-Robots-Tag: noindex, nofollow`를 붙이고, Assets는 루트 `robots.txt`·`sitemap.xml`을 정적으로 제공한다. 푸터는 사람이 읽는 실제 주소를 표시한다.

**Tech Stack:** React 19, TypeScript, Vite, Vitest, Cloudflare Workers Assets.

## Global Constraints

- 공개 제목은 주소 전체를 포함하지 않고 브랜드 중심 `A.P YOGA | 광주 동구 요가 스튜디오`를 사용한다.
- 정확한 주소는 `전남광주통합특별시 동구 문화전당로 29 (남동) 4층`만 사용한다.
- 확인되지 않은 전화번호, 운영시간, 가격, 좌표, 지도 URL은 추가하지 않는다.
- `/admin`, `/reservation/rental`, `/api/*`는 검색 색인에서 제외한다.
- 검색 엔진을 위한 숨김 키워드·키워드 meta 태그·가짜 리뷰는 만들지 않는다.
- 기존 대관·수업 예약 도메인과 API 계약을 변경하지 않는다.

---

### Task 1: 정적 검색 메타데이터와 사이트맵

**Files:**
- Create: `public/robots.txt`
- Create: `public/sitemap.xml`
- Modify: `index.html`
- Test: `tests/local-seo-static.test.ts`

**Interfaces:**
- Produces public `GET /robots.txt` and `GET /sitemap.xml` assets.
- Produces crawlable `<head>` metadata for canonical `https://apyoga.co.kr/`.

- [ ] **Step 1: Write the failing static SEO contract tests**

```ts
it("publishes one canonical public landing URL in the sitemap", () => {
  const sitemap = readFileSync("public/sitemap.xml", "utf8");
  expect(sitemap).toContain("https://apyoga.co.kr/");
  expect(sitemap).not.toContain("/admin");
});

it("provides Korean local-business metadata without putting the street address in the title", () => {
  const html = readFileSync("index.html", "utf8");
  expect(html).toContain('<title>A.P YOGA | 광주 동구 요가 스튜디오</title>');
  expect(html).not.toContain("문화전당로 29</title>");
  expect(html).toContain('rel="canonical" href="https://apyoga.co.kr/"');
  expect(html).toContain('application/ld+json');
});
```

- [ ] **Step 2: Run the test to verify failure**

Run: `npm test -- --run tests/local-seo-static.test.ts`

Expected: FAIL because the sitemap, robots file, and metadata do not exist.

- [ ] **Step 3: Add the minimal public crawl assets and metadata**

```txt
# public/robots.txt
User-agent: *
Allow: /
Sitemap: https://apyoga.co.kr/sitemap.xml
```

```xml
<!-- public/sitemap.xml -->
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://apyoga.co.kr/</loc></url>
</urlset>
```

In `index.html`, add title, Korean description, canonical, Open Graph and X tags using `/images/studio-main.jpg`. Add JSON-LD with a `LocalBusiness` yoga studio classification, the canonical URL, the verified address, image, Kakao channel URL and Instagram URL.

- [ ] **Step 4: Run the static SEO contract test**

Run: `npm test -- --run tests/local-seo-static.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit Task 1**

```bash
git add index.html public/robots.txt public/sitemap.xml tests/local-seo-static.test.ts
git commit -m "SEO 메타데이터와 사이트맵 추가"
```

### Task 2: Worker 비색인 응답 헤더

**Files:**
- Modify: `src/worker/index.ts`
- Create: `tests/seo-robots-header.test.ts`

**Interfaces:**
- Consumes `Env.ASSETS.fetch(request)`.
- Produces `X-Robots-Tag: noindex, nofollow` for `/admin`, `/reservation/rental`, and `/api/*` responses only.

- [ ] **Step 1: Write the failing Worker response tests**

```ts
it.each(["/admin", "/reservation/rental", "/api/space/availability?year=2026&month=08"])(
  "marks %s as noindex", async (path) => {
    const response = await worker.fetch(new Request(`https://apyoga.co.kr${path}`), env, context);
    expect(response.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
  },
);

it("leaves the public landing indexable", async () => {
  const response = await worker.fetch(new Request("https://apyoga.co.kr/"), env, context);
  expect(response.headers.get("X-Robots-Tag")).toBeNull();
});
```

- [ ] **Step 2: Run the test to verify failure**

Run: `npm test -- --run tests/seo-robots-header.test.ts`

Expected: FAIL because the Worker returns asset and API responses without robot headers.

- [ ] **Step 3: Add a small response-header helper in the Worker entry point**

```ts
function shouldExcludeFromSearch(pathname: string): boolean {
  return pathname === "/admin" || pathname === "/reservation/rental" || pathname.startsWith("/api/");
}

function withSearchHeaders(request: Request, response: Response): Response {
  if (!shouldExcludeFromSearch(new URL(request.url).pathname)) return response;
  const headers = new Headers(response.headers);
  headers.set("X-Robots-Tag", "noindex, nofollow");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
```

Wrap both API and asset responses with `withSearchHeaders` without changing their bodies, status codes, or existing headers.

- [ ] **Step 4: Run the Worker header test**

Run: `npm test -- --run tests/seo-robots-header.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit Task 2**

```bash
git add src/worker/index.ts tests/seo-robots-header.test.ts
git commit -m "비공개 경로 검색 제외 처리"
```

### Task 3: 푸터 지역 정보와 공개 검증

**Files:**
- Modify: `src/components/Footer.tsx`
- Modify: `src/styles.css`
- Modify: `tests/landing-contract.test.ts`

**Interfaces:**
- Produces a responsive, visible footer address for public visitors and crawlers.
- Preserves the existing Kakao contact and Instagram links.

- [ ] **Step 1: Write the failing landing contract**

```ts
it("shows A.P YOGA's verified address in the footer", () => {
  const footer = readFileSync("src/components/Footer.tsx", "utf8");
  expect(footer).toContain("전남광주통합특별시 동구 문화전당로 29 (남동) 4층");
});
```

- [ ] **Step 2: Run the test to verify failure**

Run: `npm test -- --run tests/landing-contract.test.ts`

Expected: FAIL because the footer has no address.

- [ ] **Step 3: Add the address with minimal footer styling**

Add an address element between the statement and action links. Reuse footer text color, hairline rhythm, and responsive spacing; do not create a map CTA or change existing link destinations.

- [ ] **Step 4: Run the landing contract test**

Run: `npm test -- --run tests/landing-contract.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit Task 3**

```bash
git add src/components/Footer.tsx src/styles.css tests/landing-contract.test.ts
git commit -m "푸터에 광주 스튜디오 주소 추가"
```

### Task 4: 통합 검증과 배포

**Files:**
- Verify only.

- [ ] **Step 1: Run targeted SEO verification**

Run: `npm test -- --run tests/local-seo-static.test.ts tests/seo-robots-header.test.ts tests/landing-contract.test.ts`

Expected: PASS.

- [ ] **Step 2: Run the complete quality gate**

Run: `npm test -- --run && npm run build`

Expected: all Vitest files pass and Vite production build exits 0.

- [ ] **Step 3: Deploy while retaining Cloudflare dashboard secrets**

Run: `npm exec -- wrangler deploy --keep-vars`

Expected: Worker deployment reports the `apyoga.co.kr/*` and `www.apyoga.co.kr/*` routes.

- [ ] **Step 4: Verify production crawl assets and headers**

Run:

```bash
curl -sS https://apyoga.co.kr/robots.txt
curl -sS https://apyoga.co.kr/sitemap.xml
curl -sSI https://apyoga.co.kr/admin | rg -i "x-robots-tag"
```

Expected: robots references sitemap, sitemap contains only root canonical URL, and `/admin` returns `X-Robots-Tag: noindex, nofollow`.
