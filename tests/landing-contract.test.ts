import { expect, it } from "vitest";
import { landingSectionIds } from "../src/content/siteContent";

it("keeps the specified landing sections", () => {
  expect(landingSectionIds).toEqual(["schedule", "studio", "classes", "rental"]);
});
