import { readFile } from "node:fs/promises";

const config = await readFile(new URL("../wrangler.toml", import.meta.url), "utf8");
const requiredConfig = [
  'binding = "DB"',
  'binding = "ASSETS"',
  'run_worker_first = ["/api/*"]',
  'database_id = "00000000-0000-0000-0000-000000000000"',
];

const missing = requiredConfig.filter((entry) => !config.includes(entry));

if (missing.length > 0) {
  throw new Error(`Worker configuration is missing: ${missing.join(", ")}`);
}

console.log("Worker configuration contract is present.");
