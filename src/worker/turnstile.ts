const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

type TurnstileResponse = { success?: boolean };

export async function verifyTurnstileToken(token: string, secret: string, remoteIp?: string | null): Promise<boolean> {
  if (!secret) return false;
  if (!token) return false;

  const body = new URLSearchParams({ secret, response: token });
  if (remoteIp) body.set("remoteip", remoteIp);
  try {
    const response = await fetch(TURNSTILE_VERIFY_URL, { method: "POST", body });
    if (!response.ok) return false;
    return (await response.json() as TurnstileResponse).success === true;
  } catch {
    return false;
  }
}
