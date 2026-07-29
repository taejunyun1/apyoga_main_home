import { existsSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";

it("loads global, landing, and operations styles in stable cascade order", () => {
  const main = readFileSync("src/main.tsx", "utf8");
  const imports = [
    'import "./styles.css";',
    'import "./styles/landing.css";',
    'import "./styles/operations.css";',
  ];

  expect(imports.every((statement) => main.includes(statement))).toBe(true);
  expect(main.indexOf(imports[0])).toBeLessThan(main.indexOf(imports[1]));
  expect(main.indexOf(imports[1])).toBeLessThan(main.indexOf(imports[2]));
});

it("keeps landing and operations selectors in their own files", () => {
  expect(existsSync("src/styles/landing.css")).toBe(true);
  expect(existsSync("src/styles/operations.css")).toBe(true);

  const entry = readFileSync("src/styles.css", "utf8");
  const landing = readFileSync("src/styles/landing.css", "utf8");
  const operations = readFileSync("src/styles/operations.css", "utf8");

  expect(entry).toContain("--color-ink: #171717;");
  expect(entry).not.toContain(".hero-section {");
  expect(landing).toContain(".hero-section {");
  expect(landing).toContain(".start-here {");
  expect(landing).toContain(".site-footer {");
  expect(landing).not.toContain(".admin-dashboard {");
  expect(landing).not.toContain(".rental-page {");
  expect(operations).toContain(".admin-dashboard {");
  expect(operations).toContain(".rental-page {");
  expect(operations).not.toContain(".hero-section {");
});

it("uses shared landing tokens without changing their rendered values", () => {
  const entry = readFileSync("src/styles.css", "utf8");
  const landing = readFileSync("src/styles/landing.css", "utf8");

  expect(entry).toContain("--color-ink: #171717;");
  expect(entry).toContain("--color-ivory: #faf9f6;");
  expect(entry).toContain("--color-sage: #7c8872;");
  expect(entry).toContain("--line-ink: 1px solid var(--color-ink);");
  expect(landing).toContain("var(--color-ink)");
  expect(landing).toContain("var(--line-ink)");
});

it("drops selectors for landing components that are no longer rendered", () => {
  const app = readFileSync("src/App.tsx", "utf8");
  const landing = readFileSync("src/styles/landing.css", "utf8");

  expect(app).not.toContain("<ThisWeek");
  expect(app).not.toContain("<ClassAccordion");
  expect(landing).not.toContain(".week-section");
  expect(landing).not.toContain(".week-day");
  expect(landing).not.toContain(".classes-section");
  expect(landing).not.toContain(".class-accordion");
  expect(landing).not.toContain(".class-notice");
});
