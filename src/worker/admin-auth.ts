const ADMIN_COOKIE_NAME = "ap_space_admin";
const SESSION_MAX_AGE_SECONDS = 8 * 60 * 60;
export const ADMIN_PASSWORD_MAX_LENGTH = 14;

export interface AdminCredentialSecrets {
  ADMIN_USERNAME: string;
  ADMIN_PASSWORD_HASH: string;
}

function secureEqual(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  return difference === 0;
}

export function parseAdminCookie(cookieHeader: string | null): string | undefined {
  if (!cookieHeader) return undefined;
  return cookieHeader.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${ADMIN_COOKIE_NAME}=`))?.slice(ADMIN_COOKIE_NAME.length + 1);
}

function hex(bytes: ArrayBuffer): string {
  return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function hashAdminPassword(password: string): Promise<string> {
  return hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(password)));
}

export async function verifyAdminCredentials(username: string, password: string, secrets: AdminCredentialSecrets): Promise<boolean> {
  if (password.length > ADMIN_PASSWORD_MAX_LENGTH) return false;
  const passwordHash = await hashAdminPassword(password);
  return secureEqual(username, secrets.ADMIN_USERNAME) && secureEqual(passwordHash, secrets.ADMIN_PASSWORD_HASH.toLowerCase());
}

export function adminSessionCookie(sessionId: string, now = new Date()): string {
  const expires = new Date(now.getTime() + SESSION_MAX_AGE_SECONDS * 1000).toUTCString();
  return `${ADMIN_COOKIE_NAME}=${sessionId}; Max-Age=${SESSION_MAX_AGE_SECONDS}; Expires=${expires}; HttpOnly; Secure; SameSite=Strict; Path=/api/admin`;
}

export function expiredAdminSessionCookie(): string {
  return `${ADMIN_COOKIE_NAME}=; Max-Age=0; HttpOnly; Secure; SameSite=Strict; Path=/api/admin`;
}

export function sessionExpiry(now = new Date()): string {
  return new Date(now.getTime() + SESSION_MAX_AGE_SECONDS * 1000).toISOString();
}

export async function createAdminSession(db: D1Database, now = new Date()): Promise<{ id: string; expiresAt: string }> {
  const id = crypto.randomUUID();
  const expiresAt = sessionExpiry(now);
  await db.prepare("INSERT INTO admin_sessions (id, expires_at) VALUES (?, ?)").bind(id, expiresAt).run();
  return { id, expiresAt };
}

export async function hasActiveAdminSession(db: D1Database, sessionId: string | undefined, now = new Date()): Promise<boolean> {
  if (!sessionId) return false;
  const session = await db.prepare("SELECT id FROM admin_sessions WHERE id = ? AND expires_at > ?").bind(sessionId, now.toISOString()).first<{ id: string }>();
  return session !== null;
}

export async function deleteAdminSession(db: D1Database, sessionId: string | undefined): Promise<void> {
  if (sessionId) await db.prepare("DELETE FROM admin_sessions WHERE id = ?").bind(sessionId).run();
}
