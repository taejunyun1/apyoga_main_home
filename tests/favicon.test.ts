import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const html = readFileSync("index.html", "utf8");

describe("A.P YOGA favicon", () => {
  it("links the versioned SVG favicon and Apple touch icon", () => {
    expect(html).toContain('rel="icon" type="image/svg+xml" href="/favicon.svg?v=20260804"');
    expect(html).toContain('rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=20260804"');
    expect(existsSync("public/favicon.svg")).toBe(true);
    expect(existsSync("public/apple-touch-icon.png")).toBe(true);
  });

  it("uses the approved quilt-three-leaf SVG palette and geometry", () => {
    const svg = readFileSync("public/favicon.svg", "utf8");
    expect(svg).toContain('viewBox="0 0 64 64"');
    for (const color of ["#FAF9F6", "#171717", "#7F8F7A", "#FFD65A", "#D97C59"]) {
      expect(svg).toContain(color);
    }
    expect(svg).not.toMatch(/<text\b|font-family=/);
  });
});
