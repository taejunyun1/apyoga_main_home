import { readFile } from "node:fs/promises";

const config = await readFile(new URL("../wrangler.toml", import.meta.url), "utf8");
const requiredConfig = [
  'binding = "DB"',
  'binding = "ASSETS"',
  'run_worker_first = ["/api/*"]',
];

const missing = requiredConfig.filter((entry) => !config.includes(entry));

if (missing.length > 0) {
  throw new Error(`Worker configuration is missing: ${missing.join(", ")}`);
}

const d1DatabaseId = config.match(
  /^database_id\s*=\s*"([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})"\s*$/im,
);

if (!d1DatabaseId) {
  throw new Error("Worker configuration must include a valid D1 database UUID.");
}

console.log("Worker configuration contract is present.");
