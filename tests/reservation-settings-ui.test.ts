import { expect, it } from "vitest";
import { readFileSync } from "node:fs";

it("keeps Naver reservation links configurable from the administrator", () => {
  const app = readFileSync("src/App.tsx", "utf8");
  const manager = readFileSync("src/features/admin/ReservationSettingsManager.tsx", "utf8");
  const registry = readFileSync("src/features/admin/admin-save-registry.ts", "utf8");

  expect(app).toContain("useReservationSettings");
  expect(manager).toContain("네이버 예약");
  expect(manager).toContain("연결");
  expect(registry).toContain('"reservationSettings"');
});
