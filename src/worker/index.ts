import type { Env } from "./env";
import { cleanupExpiredRecords } from "./cleanup";
import { handleApiRequest } from "./router";

function shouldExcludeFromSearch(pathname: string): boolean {
  return pathname === "/admin" || pathname === "/reservation/rental" || pathname.startsWith("/api/");
}

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Content-Security-Policy": "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
} as const;

function withResponseHeaders(request: Request, response: Response): Response {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) headers.set(name, value);
  if (shouldExcludeFromSearch(new URL(request.url).pathname)) {
    headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const apiResponse = await handleApiRequest(request, env);
    const response = apiResponse ?? await env.ASSETS.fetch(request);
    return withResponseHeaders(request, response);
  },
  async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(cleanupExpiredRecords(env.DB));
  },
} satisfies ExportedHandler<Env>;
