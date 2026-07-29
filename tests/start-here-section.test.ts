import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import {
  naverReservationUrl,
  startHereActions,
  startHereSectionId,
  toggleExpandedClass,
} from "../src/components/StartHereSection";

it("declares the three-step path to Naver reservation without a duplicate Classes destination", () => {
  expect(startHereSectionId).toBe("start-here");
  expect(startHereActions).toEqual(["openSchedule", "toggleClassPreview", "openNaverReservation"]);
  expect(naverReservationUrl).toBe("https://pcmap.place.naver.com/place/1046628757/ticket?entry=bmp");
});

it("replaces the duplicate Classes section with Start Here before Rental", () => {
  const app = readFileSync("src/App.tsx", "utf8");

  expect(app).not.toContain("<ClassAccordion");
  expect(app.indexOf("<StudioSection")).toBeLessThan(app.indexOf("<StartHereSection"));
  expect(app.indexOf("<StartHereSection")).toBeLessThan(app.indexOf("<RentalSection"));
  expect(app).toContain("onOpenSchedule");
});

it("moves the former Classes photo mosaic into the Studio section", () => {
  const studio = readFileSync("src/components/StudioSection.tsx", "utf8");
  const css = readFileSync("src/styles/landing.css", "utf8");

  expect(studio).toContain("studio-section__images");
  expect(studio).toContain("landingImages.classes.map");
  expect(studio).toContain("studio-section__image--${index + 1}");
  expect(css).toContain(".studio-section__images { position: relative; min-height: min(66rem, 82vw);");
});

it("styles the Start Here cards and expandable preview without changing the schedule dialog", () => {
  const css = readFileSync("src/styles/landing.css", "utf8");

  expect(css).toContain(".start-here__flow { display: grid; grid-template-columns: repeat(3, 1fr);");
  expect(css).toContain(".start-here__choose.is-open");
  expect(css).toContain(".start-here__reserve");
  expect(css).toContain(".start-here__class-list article:last-of-type { border-bottom: 0; }");
});

it("keeps the class preview collapsed until the visitor chooses the card", () => {
  const css = readFileSync("src/styles/landing.css", "utf8");

  expect(css).toContain(".start-here__class-preview[hidden] { display: none; }");
});

it("opens one class row at a time and closes it when selected again", () => {
  expect(toggleExpandedClass(null, "hatha")).toBe("hatha");
  expect(toggleExpandedClass("hatha", "yin")).toBe("yin");
  expect(toggleExpandedClass("yin", "yin")).toBeNull();
});

it("uses real accordion buttons instead of a decorative plus symbol", () => {
  const startHere = readFileSync("src/components/StartHereSection.tsx", "utf8");

  expect(startHere).toContain('className="start-here__class-trigger"');
  expect(startHere).toContain("aria-expanded={expanded}");
  expect(startHere).toContain("getClassDefinitionSchedule");
  expect(startHere).not.toContain('<b aria-hidden="true">+</b>');
});

it("renumbers Start Here and the following rental section", () => {
  const startHere = readFileSync("src/components/StartHereSection.tsx", "utf8");
  const rental = readFileSync("src/components/RentalSection.tsx", "utf8");

  expect(startHere).toContain("03 / START HERE");
  expect(rental).toContain("04 / 공간 대관");
});
