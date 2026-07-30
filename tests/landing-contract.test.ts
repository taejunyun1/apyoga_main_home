import { existsSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { landingImages, landingSectionIds, menuItems } from "../src/content/siteContent";
import {
  scheduleOverlayActions,
  scheduleOverlayId,
} from "../src/components/ScrollScheduleOverlay";

it("keeps the specified landing sections", () => {
  expect(landingSectionIds).toEqual(["schedule", "studio", "start-here", "rental"]);
});

it("sends contact links to the Kakao channel", () => {
  const kakaoChannelUrl = "https://pf.kakao.com/_ExjfRs?utm_source=ig&utm_medium=social&utm_content=link_in_bio&fbclid=PAcGRvZgJleHRuA2FlbQIxMQBzcnRjBmFwcF9pZA85MzY2MTk3NDMzOTI0NTkAAacSiVlwUtUKiuAfOnAq2WY08er0_PgaA_OdE5Oa9ReKAujoYEU96efdiRg4kw_aem_CQ2z_47UYfrLtie2mkDDcQ";
  const footer = readFileSync("src/components/Footer.tsx", "utf8");

  expect(menuItems.find((item) => item.label === "Contact")?.href).toBe(kakaoChannelUrl);
  expect(footer).toContain(`href="${kakaoChannelUrl}"`);
});

it("shows A.P YOGA's verified address in the footer", () => {
  const footer = readFileSync("src/components/Footer.tsx", "utf8");

  expect(footer).toContain("전남광주통합특별시 동구 문화전당로 29 (남동) 4층");
});

it("gives the schedule overlay the destination used by its schedule link", () => {
  expect(scheduleOverlayId).toBe("schedule");
});

it("keeps the full-schedule opening action on the landing schedule", () => {
  expect(scheduleOverlayActions).toEqual(["openFullSchedule"]);
});

it("tracks the approved landing interactions at their actual click locations", () => {
  const header = readFileSync("src/components/SiteHeader.tsx", "utf8");
  const startHere = readFileSync("src/components/StartHereSection.tsx", "utf8");
  const schedule = readFileSync("src/components/ScrollScheduleOverlay.tsx", "utf8");
  const rental = readFileSync("src/components/RentalSection.tsx", "utf8");

  expect(header).toContain('trackInteraction("naver_reservation", "header")');
  expect(startHere).toContain('trackInteraction("naver_reservation", "start_here")');
  expect(startHere).toContain('trackInteraction("full_schedule", "start_here")');
  expect(schedule).toContain('trackInteraction("full_schedule", "weekly_schedule")');
  expect(rental).toContain('trackInteraction("naver_map", "studio_location")');
});

it("uses supplied photography instead of the placeholder on the landing page", () => {
  expect(landingImages.hero).toBe("/images/studio-main.jpg");
  expect(landingImages.classes).toHaveLength(4);
  expect(Object.values(landingImages)).not.toContain("/images/ap-yoga-studio-placeholder.png");
});

it("uses four supplied images for the rental carousel", () => {
  expect(landingImages.rental).toEqual([
    { src: "/images/_IMG0183.jpg", alt: "따뜻한 테이블이 놓인 A.P YOGA 공간" },
    { src: "/images/_IMG0270.jpg", alt: "넓게 비워진 A.P YOGA 요가 공간" },
    { src: "/images/studio-main.jpg", alt: "채광이 들어오는 A.P YOGA 요가 공간" },
    { src: "/images/_IMG0255.jpg", alt: "A.P YOGA의 주방 공간" },
  ]);
});

it("gives rental photo controls accessible labels", () => {
  const rental = readFileSync("src/components/RentalSection.tsx", "utf8");

  expect(rental).toContain('aria-label="이전 공간 사진"');
  expect(rental).toContain('aria-label="다음 공간 사진"');
  expect(rental).toContain('aria-roledescription="carousel"');
});

it("keeps the rental guide collapsed behind an accessible toggle", () => {
  const rental = readFileSync("src/components/RentalSection.tsx", "utf8");

  expect(rental).toContain('aria-controls="rental-guide-content"');
  expect(rental).toContain("aria-expanded={guideOpen}");
  expect(rental).toContain("공간 및 이용 안내");
});

it("adds the studio location after the rental guide without a new section number", () => {
  const rental = readFileSync("src/components/RentalSection.tsx", "utf8");
  const addressCopy = readFileSync("src/components/studio-address-copy.ts", "utf8");

  expect(rental).toContain("STUDIO LOCATION");
  expect(rental).toContain("{studioAddress}");
  expect(addressCopy).toContain("광주광역시 동구 문화전당로 29 (남동) 4층");
  expect(rental).toContain("양림공영주차장");
  expect(rental).toContain("ACC 지하주차장 B구역");
  expect(rental).toContain("문화전당역 1·2번 출구");
  expect(rental).not.toContain("국립아시아문화전당 인근");
  expect(rental).toContain("네이버 지도에서 보기");
  expect(rental).toContain('const naverMapUrl = "https://naver.me/5RhfKNtk"');
  expect(rental).toContain('aria-label="스튜디오 주소 복사"');
  expect(rental).toContain("copyStudioAddress");
  expect(rental).toContain("복사됨");
  expect(rental).toContain("다시 시도");
  expect(rental).toContain('target="_blank"');
  expect(rental).not.toContain("05 / LOCATION");
});

it("styles the studio location with the existing landing tokens", () => {
  const css = readFileSync("src/styles/landing.css", "utf8");

  expect(css).toContain(".studio-location { display: grid;");
  expect(css).toContain("grid-template-columns: repeat(2, minmax(0, 1fr));");
  expect(css).toContain("background: var(--color-warm-gray);");
  expect(css).toContain("--studio-location-block-gap:");
  expect(css).toContain("row-gap: var(--studio-location-block-gap);");
  expect(css).toContain(".studio-location__access div + div");
  expect(css).toContain(".studio-location__address-row");
  expect(css).toContain(".studio-location__copy-button");
  expect(css).toContain(".studio-location__map { border-left: var(--line-ink);");
  expect(css).toContain("aspect-ratio: 2.35 / 1;");
  expect(css).toContain("object-position: center 57%;");
});

it("uses a focused SVG map with only essential location landmarks", () => {
  const mapPath = "public/images/studio-location-map.svg";

  expect(existsSync(mapPath)).toBe(true);
  if (!existsSync(mapPath)) return;

  const rental = readFileSync("src/components/RentalSection.tsx", "utf8");
  const map = readFileSync(mapPath, "utf8");

  expect(rental).toContain('src="/images/studio-location-map.svg"');
  expect(map).toContain("A.P YOGA");
  expect(map).toContain("문화전당역 1·2번 출구");
  expect(map).toContain("국립아시아문화전당");
  expect(map).toContain('viewBox="0 0 1400 900"');
  expect(map).toContain("도보 약 4분");
  expect(map).toContain('id="walking-route"');
  expect(map).toContain('id="station-label"');
  expect(map).toContain('id="studio-label"');
  expect(map).toContain('id="acc-label"');
  expect(map).toContain('class="map-label-plate"');
  expect(map).not.toContain("동구청");
  expect(map).not.toContain("금남로4가역");
  expect(map).not.toContain("ACC 주차장");
});

it("uses global mobile spacing tokens and avoids viewport-height media gaps", () => {
  const global = readFileSync("src/styles.css", "utf8");
  const landing = readFileSync("src/styles/landing.css", "utf8");

  expect(global).toContain("--space-section-y-mobile");
  expect(global).toContain("--space-content-gap-mobile");
  expect(landing).toContain(".split-section__image { min-height: auto;");
  expect(landing).toContain("aspect-ratio: 4 / 5;");
  expect(landing).toContain(".rental-carousel__button");
  expect(landing).toContain(".rental-guide__toggle");
});

it("keeps the schedule dialog animated while respecting reduced motion", () => {
  const css = readFileSync("src/styles/landing.css", "utf8");

  expect(css).toContain(".schedule-dialog-backdrop");
  expect(css).toContain(".schedule-dialog");
  expect(css).toContain("@media (prefers-reduced-motion: reduce)");
});

it("uses the landing schedule gradient in the full-schedule dialog", () => {
  const css = readFileSync("src/styles/landing.css", "utf8");

  expect(css).toContain(".schedule-dialog { min-height: calc(100svh - clamp(1.4rem, 3vw, 3rem)); background: var(--color-sunflower); background-image: linear-gradient(118deg, var(--color-sunflower) 0%, var(--color-sunflower-soft) 48%, var(--color-sunflower) 100%);");
});

it("does not reserve viewport-height space below the footer on mobile", () => {
  const css = readFileSync("src/styles/landing.css", "utf8");
  const mobileStyles = css.slice(css.indexOf("@media (max-width: 760px)"));

  expect(mobileStyles).toContain(".site-footer { min-height: auto;");
});

it("keeps the mobile footer statement compact", () => {
  const css = readFileSync("src/styles/landing.css", "utf8");
  const mobileStyles = css.slice(css.indexOf("@media (max-width: 760px)"));

  expect(mobileStyles).toContain(".site-footer__statement { margin: 4.5rem 0 5rem;");
});

it("prevents end-of-page overscroll from exposing a blank canvas", () => {
  const css = readFileSync("src/styles.css", "utf8");

  expect(css).toContain("html { scroll-behavior: smooth; overscroll-behavior-y: none; background: var(--color-sage); }");
});

it("offers mobile-native PNG saving from the full-schedule dialog", () => {
  const component = readFileSync("src/components/ScheduleOverlay.tsx", "utf8");
  const css = readFileSync("src/styles/landing.css", "utf8");

  expect(component).toContain("이미지 저장");
  expect(component).toContain("toBlob");
  expect(component).toContain("canShareScheduleImage");
  expect(component).toContain("window.navigator.share");
  expect(css).toContain("schedule-dialog__export-error");
});
