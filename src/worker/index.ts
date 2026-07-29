import type { Env } from "./env";
import { cleanupExpiredRecords } from "./cleanup";
import { handleApiRequest } from "./router";

function shouldExcludeFromSearch(pathname: string): boolean {
  return pathname === "/admin" || pathname === "/reservation/rental" || pathname.startsWith("/api/");
}

function withSearchHeaders(request: Request, response: Response): Response {
  if (!shouldExcludeFromSearch(new URL(request.url).pathname)) return response;
  const headers = new Headers(response.headers);
  headers.set("X-Robots-Tag", "noindex, nofollow");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const apiResponse = await handleApiRequest(request, env);
    const response = apiResponse ?? await env.ASSETS.fetch(request);
    return withSearchHeaders(request, response);
  },
  async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(cleanupExpiredRecords(env.DB));
  },
} satisfies ExportedHandler<Env>;
