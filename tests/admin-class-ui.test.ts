import { expect, it } from "vitest";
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
