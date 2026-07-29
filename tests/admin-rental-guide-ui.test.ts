import { expect, it } from "vitest";
import { rentalGuideSaveSection } from "../src/features/admin/RentalGuideManager";
import { adminSaveSectionOrder } from "../src/features/admin/admin-save-registry";

it("registers the rental guide with the all-save operation", () => {
  expect(rentalGuideSaveSection).toBe("rentalGuide");
  expect(adminSaveSectionOrder).toContain(rentalGuideSaveSection);
});
