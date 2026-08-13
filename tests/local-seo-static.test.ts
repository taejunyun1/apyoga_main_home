import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

it("publishes one canonical public landing URL in the sitemap", () => {
  const sitemap = readFileSync("public/sitemap.xml", "utf8");

  expect(sitemap).toContain("https://apyoga.co.kr/");
  expect(sitemap).not.toContain("/admin");
  expect(sitemap).not.toContain("/reservation/rental");
});

it("connects robots to the canonical sitemap", () => {
  const robots = readFileSync("public/robots.txt", "utf8");

  expect(robots).toContain("User-agent: *");
  expect(robots).toContain("Disallow: /admin");
  expect(robots).toContain("Disallow: /reservation/rental");
  expect(robots).toContain("Disallow: /api/");
  expect(robots).toContain("Sitemap: https://apyoga.co.kr/sitemap.xml");
});

it("provides Korean local-business metadata without putting the street address in the title", () => {
  const html = readFileSync("index.html", "utf8");

  expect(html).toContain("<title>A.P YOGA | 광주 원데이 요가·동구 요가 스튜디오</title>");
  expect(html).not.toContain("문화전당로 29</title>");
  expect(html).toContain('rel="canonical" href="https://apyoga.co.kr/"');
  expect(html).toContain('name="naver-site-verification" content="456b313b959b41f2a13d97e481cd9685d32df706"');
  expect(html).toContain('property="og:image" content="https://apyoga.co.kr/images/studio-main.jpg"');
  expect(html).toContain('type="application/ld+json"');
  expect(html).toContain('"streetAddress": "문화전당로 29 (남동) 4층"');
});
