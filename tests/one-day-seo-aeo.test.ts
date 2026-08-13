import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

function structuredDataFromIndex(): Record<string, unknown> {
  const html = readFileSync("index.html", "utf8");
  const match = html.match(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/);
  expect(match).not.toBeNull();
  return JSON.parse(match?.[1] ?? "{}");
}

it("describes the Gwangju one-day yoga offer for travelers in search metadata", () => {
  const html = readFileSync("index.html", "utf8");

  expect(html).toContain("<title>A.P YOGA | 광주 원데이 요가·동구 요가 스튜디오</title>");
  expect(html).toContain("광주 여행 중 참여할 수 있는 원데이 요가");
  expect(html).toContain("문화전당역");
  expect(html).toContain('name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"');
});

it("connects the website, studio, and one-day yoga service as named entities", () => {
  const data = structuredDataFromIndex();
  const graph = data["@graph"] as Array<Record<string, unknown>>;

  expect(Array.isArray(graph)).toBe(true);
  expect(graph.some((item) => item["@id"] === "https://apyoga.co.kr/#website" && item["@type"] === "WebSite")).toBe(true);
  expect(graph.some((item) => item["@id"] === "https://apyoga.co.kr/#studio" && Array.isArray(item["@type"]))).toBe(true);
  expect(graph.some((item) => item["@id"] === "https://apyoga.co.kr/#one-day-yoga" && item["@type"] === "Service")).toBe(true);
  expect(JSON.stringify(data)).toContain("광주 원데이 요가");
  expect(JSON.stringify(data)).toContain("https://naver.me/5RhfKNtk");
});

it("keeps the one-day offer visible and linked to the managed Naver reservation URL", () => {
  const component = readFileSync("src/components/StartHereSection.tsx", "utf8");

  expect(component).toContain("ONE-DAY PRACTICE");
  expect(component).toContain("광주 여행 중에도");
  expect(component).toContain("하루 수련을 이어가세요.");
  expect(component).toContain("국립아시아문화전당");
  expect(component).toContain("문화전당역 1·2번 출구에서 도보 약 4분");
  expect(component).toContain("원데이 요가 일정·예약 보기");
  expect(component).toContain("href={reservationUrl}");
  expect(component).toContain('trackInteraction("naver_reservation", "start_here")');
});

it("allows search-oriented OpenAI crawlers only on public content", () => {
  const robots = readFileSync("public/robots.txt", "utf8");

  for (const agent of ["OAI-SearchBot", "ChatGPT-User"]) {
    expect(robots).toContain(`User-agent: ${agent}`);
  }
  expect(robots.match(/Disallow: \/admin/g)).toHaveLength(3);
  expect(robots.match(/Disallow: \/api\//g)).toHaveLength(3);
  expect(robots.match(/Disallow: \/reservation\/rental/g)).toHaveLength(3);
});
