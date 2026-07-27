import { describe, expect, it } from "vitest";
import { getPublicClassContent } from "../src/worker/class-content";

function dbWith(rows: Record<string, unknown>[]): D1Database {
  return {
    prepare() {
      return { bind: () => ({ all: async () => ({ results: rows }) }) } as unknown as D1PreparedStatement;
    },
  } as D1Database;
}

describe("public class content", () => {
  it("groups active schedule items into seven weekday columns", async () => {
    const content = await getPublicClassContent(dbWith([
      { id: "tue-morning", weekday: 1, start_time: "06:10", title: "Morning practice", display_order: 1 },
    ]));

    expect(content.week).toHaveLength(7);
    expect(content.week[1].items[0]).toMatchObject({ startTime: "06:10", title: "Morning practice" });
    expect(content.week[0].items).toEqual([]);
  });
});
