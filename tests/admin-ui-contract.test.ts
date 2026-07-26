import { expect, it } from "vitest";
import { adminRentalActions } from "../src/features/admin/AdminRentalDashboard";

it("keeps required rental operations", () => {
  expect(adminRentalActions).toEqual(["approve", "reject", "cancel", "complete", "block", "editSlot"]);
});
