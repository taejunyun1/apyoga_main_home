import type { Env } from "./env";
import { cleanupExpiredRecords } from "./cleanup";
import { handleApiRequest } from "./router";

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const apiResponse = await handleApiRequest(request, env);
    if (apiResponse) return apiResponse;
    return env.ASSETS.fetch(request);
  },
  async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(cleanupExpiredRecords(env.DB));
  },
} satisfies ExportedHandler<Env>;
