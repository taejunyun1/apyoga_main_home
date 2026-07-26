import type { Env } from "./env";
import { handleApiRequest } from "./router";

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const apiResponse = await handleApiRequest(request, env.DB);
    if (apiResponse) return apiResponse;
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
