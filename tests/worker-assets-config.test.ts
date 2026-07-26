import { expect, it } from "vitest";
import { readFileSync } from "node:fs";

it("configures Workers Assets to serve the SPA for direct reservation routes", () => {
  const config = readFileSync(new URL("../wrangler.toml", import.meta.url), "utf8");

  expect(config).toMatch(/not_found_handling\s*=\s*"single-page-application"/);
});
