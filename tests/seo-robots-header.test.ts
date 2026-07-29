import { expect, it } from "vitest";
import worker from "../src/worker/index";
import type { Env } from "../src/worker/env";

const env = {
  ASSETS: {
    fetch: async () => new Response("asset", { status: 200, headers: { "Content-Type": "text/html" } }),
  },
} as unknown as Env;

const context = { waitUntil() {} } as unknown as ExecutionContext;

it.each(["/admin", "/reservation/rental", "/api/not-found"])("marks %s as noindex", async (path) => {
  const response = await worker.fetch(new Request(`https://apyoga.co.kr${path}`), env, context);

  expect(response.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
});

it("leaves the public landing indexable", async () => {
  const response = await worker.fetch(new Request("https://apyoga.co.kr/"), env, context);

  expect(response.headers.get("X-Robots-Tag")).toBeNull();
});
