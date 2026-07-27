import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";

const workerConfig = `
name = "contract-fixture"
main = "src/worker/index.ts"

[[d1_databases]]
binding = "DB"
database_id = "00000000-0000-0000-0000-000000000000"

[assets]
binding = "ASSETS"
run_worker_first = ["/api/*"]
`;

function runSmokeWith(fileName: string, content: string, directory = "src"): string {
  const fixtureRoot = mkdtempSync(join(tmpdir(), "ap-yoga-contract-"));
  try {
    mkdirSync(join(fixtureRoot, directory), { recursive: true });
    writeFileSync(join(fixtureRoot, "wrangler.toml"), workerConfig);
    writeFileSync(join(fixtureRoot, directory, fileName), content);
    try {
      execFileSync(process.execPath, ["scripts/contract-smoke.mjs"], {
        cwd: process.cwd(),
        env: { ...process.env, CONTRACT_PROJECT_ROOT: fixtureRoot },
        encoding: "utf8",
        stdio: "pipe",
      });
      throw new Error("Expected the contract smoke script to reject the fixture.");
    } catch (error) {
      const output = `${(error as { stdout?: string }).stdout ?? ""}\n${(error as { stderr?: string }).stderr ?? ""}`;
      expect(output).toContain("Disallowed integration or secret");
      return output;
    }
  } finally {
    rmSync(fixtureRoot, { recursive: true, force: true });
  }
}

function expectSmokeToPass(fileName: string, content: string): void {
  const fixtureRoot = mkdtempSync(join(tmpdir(), "ap-yoga-contract-"));
  try {
    mkdirSync(join(fixtureRoot, "src"), { recursive: true });
    writeFileSync(join(fixtureRoot, "wrangler.toml"), workerConfig);
    writeFileSync(join(fixtureRoot, "src", fileName), content);
    expect(() => execFileSync(process.execPath, ["scripts/contract-smoke.mjs"], {
      cwd: process.cwd(),
      env: { ...process.env, CONTRACT_PROJECT_ROOT: fixtureRoot },
      encoding: "utf8",
      stdio: "pipe",
    })).not.toThrow();
  } finally {
    rmSync(fixtureRoot, { recursive: true, force: true });
  }
}

it("rejects legacy APyoga service references in source files", () => {
  expect(runSmokeWith("legacy.ts", 'const endpoint = "https://api.apyoga.co.kr/api/reservations";')).toContain("legacy.ts");
});

it("rejects class booking endpoint markers in built bundles", () => {
  expect(runSmokeWith("app.js", 'fetch("/api/class-bookings")', "dist/assets")).toContain("app.js");
});

it("allows the public read-only class content endpoint", () => {
  expectSmokeToPass("content.ts", 'fetch("/api/classes/content")');
});

it.each([
  "/api/classes/content/bookings",
  "/api/classes/yoga/enroll",
  "/api/classes/schedule/reservations",
])("rejects class booking paths outside the exact public content endpoint: %s", (endpoint) => {
  expect(runSmokeWith("class-booking.ts", `fetch("${endpoint}")`)).toContain("class-booking.ts");
});

it("rejects hard-coded secret values while allowing secret names to remain in source", () => {
  expect(runSmokeWith("secrets.ts", 'const RESEND_API_KEY = "re_1234567890abcdefghijklmnop";')).toContain("secrets.ts");
});
