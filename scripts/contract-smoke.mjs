import { readdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";

const projectRoot = resolve(process.env.CONTRACT_PROJECT_ROOT ?? new URL("..", import.meta.url).pathname);
const config = await readFile(resolve(projectRoot, "wrangler.toml"), "utf8");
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

const forbiddenPatterns = [
  { label: "legacy APyoga API/CRM reference", pattern: /\b(?:api\.apyoga\.co\.kr|apyoga[_-]?app|legacy[\s_-]*(?:api|crm|booking|reservation))\b/i },
  { label: "class booking endpoint", pattern: /\/api\/(?:classes(?=[?'"`]|$)|classes\/(?:bookings|reservations)(?=[/?'"`]|$)|(?:class-bookings|class\/bookings|class-reservations|class\/reservations|reservations|bookings)(?=[/?'"`]|$))/i },
  { label: "Resend API token", pattern: /\bre_[A-Za-z0-9_-]{16,}\b/ },
  { label: "hard-coded secret assignment", pattern: /\b(?:RESEND_API_KEY|ADMIN_PASSWORD|TURNSTILE_SECRET_KEY|api[_-]?key|apiKey|secret|password(?:Hash)?)\b\s*(?:=|:)\s*["'`][^"'`\r\n]+["'`]/i },
];

async function sourceFiles(directory) {
  try {
    const entries = await readdir(directory, { withFileTypes: true });
    const files = [];
    for (const entry of entries) {
      const path = resolve(directory, entry.name);
      if (entry.isDirectory()) files.push(...await sourceFiles(path));
      else if (entry.isFile()) files.push(path);
    }
    return files;
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") return [];
    throw error;
  }
}

const scanDirectories = [resolve(projectRoot, "src"), resolve(projectRoot, "dist")];
const violations = [];
for (const file of (await Promise.all(scanDirectories.map(sourceFiles))).flat()) {
  const text = await readFile(file, "utf8");
  for (const { label, pattern } of forbiddenPatterns) {
    if (pattern.test(text)) violations.push(`${file.slice(projectRoot.length + 1)}: ${label}`);
  }
}

if (violations.length > 0) {
  throw new Error(`Disallowed integration or secret reference found:\n${violations.join("\n")}`);
}

console.log("Worker configuration and integration contract are present.");
