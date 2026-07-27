import { expect, it } from "vitest";
import {
  reloadAfterAdminClassMutation,
  shouldShowAdminDashboardLoading,
} from "../src/features/admin/AdminRentalDashboard";
import { classContentAdminActions } from "../src/features/admin/ClassContentManager";

it("keeps the required admin content actions", () => {
  expect(classContentAdminActions).toEqual([
    "addSchedule",
    "saveSchedule",
    "deleteSchedule",
    "addDefinition",
    "saveDefinition",
    "deleteDefinition",
  ]);
});

it("keeps class editing mounted during reloads after the initial dashboard load", () => {
  expect(shouldShowAdminDashboardLoading(true, false)).toBe(true);
  expect(shouldShowAdminDashboardLoading(true, true)).toBe(false);
});

it("reports a failed reload after a successful class mutation", async () => {
  const reloadFailure = new Error("관리자 데이터를 저장하지 못했습니다.");

  await expect(reloadAfterAdminClassMutation(
    async () => undefined,
    async () => { throw reloadFailure; },
  )).rejects.toBe(reloadFailure);
});
