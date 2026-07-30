import type { InteractionEventName } from "../../worker/analytics";

type InteractionRequest = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

export function trackInteraction(
  eventName: InteractionEventName,
  eventSource: string,
  request: InteractionRequest = fetch,
): void {
  void request("/api/analytics/events", {
    method: "POST",
    keepalive: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ eventName, eventSource }),
  }).catch(() => undefined);
}
