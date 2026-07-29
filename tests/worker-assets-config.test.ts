import { expect, it } from "vitest";
import { readFileSync } from "node:fs";

it("configures Workers Assets to serve the SPA for direct reservation routes", () => {
  const config = readFileSync(new URL("../wrangler.toml", import.meta.url), "utf8");

  expect(config).toMatch(/not_found_handling\s*=\s*"single-page-application"/);
  expect(config).toMatch(/run_worker_first\s*=\s*true/);
});

it("persists a sampled production log stream for operational incidents", () => {
  const config = readFileSync(new URL("../wrangler.toml", import.meta.url), "utf8");

  expect(config).toMatch(/\[observability\][\s\S]*enabled\s*=\s*true/);
  expect(config).toMatch(/\[observability\][\s\S]*head_sampling_rate\s*=\s*0\.1/);
});
