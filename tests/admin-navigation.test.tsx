import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import {
  AdminNavigation,
  AdminPanel,
  adminViewFromHash,
  adminViewHash,
  adminViews,
} from "../src/features/admin/AdminNavigation";

describe("admin menu navigation", () => {
  it("defines the five approved operation views", () => {
    expect(adminViews.map((item) => [item.id, item.label])).toEqual([
      ["overview", "홈"],
      ["bookings", "대관 신청"],
      ["rental-calendar", "대관 일정"],
      ["classes", "수업 관리"],
      ["settings", "설정·기록"],
    ]);
  });

  it("reads supported URL hashes and falls back to overview", () => {
    expect(adminViewFromHash("#bookings")).toBe("bookings");
    expect(adminViewFromHash("#rental-calendar")).toBe("rental-calendar");
    expect(adminViewFromHash("#unknown")).toBe("overview");
    expect(adminViewFromHash("")).toBe("overview");
  });

  it("creates stable hashes for menu links", () => {
    expect(adminViewHash("overview")).toBe("#overview");
    expect(adminViewHash("settings")).toBe("#settings");
  });
});

it("marks the current menu and hides inactive panels accessibly", () => {
  const navigation = renderToStaticMarkup(
    <AdminNavigation activeView="classes" onChange={() => undefined} />,
  );
  const inactivePanel = renderToStaticMarkup(
    <AdminPanel view="settings" activeView="classes">설정</AdminPanel>,
  );

  expect(navigation).toContain('href="#classes" aria-current="page"');
  expect(inactivePanel).toContain('data-admin-view="settings" hidden=""');
});

it("styles a desktop rail and a mobile horizontal menu", () => {
  const css = readFileSync("src/styles/admin.css", "utf8");

  expect(css).toContain(".admin-dashboard__workspace");
  expect(css).toContain("grid-template-columns: minmax(13rem, 16rem) minmax(0, 1fr)");
  expect(css).toContain(".admin-navigation");
  expect(css).toContain("position: sticky");
  expect(css).toContain('.admin-navigation a[aria-current="page"]');
  expect(css).toContain("overflow-x: auto");
});
