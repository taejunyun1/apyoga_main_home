const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_BLOCK_MS = 15 * 60 * 1000;
const LOGIN_FAILURE_LIMIT = 5;

type LoginAttemptRow = {
  failed_count: number;
  window_started_at: string;
  blocked_until: string | null;
};

export type LoginLimit = {
  limited: boolean;
  retryAfterSeconds: number;
};

function hex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function loginIdentifierHash(ip: string, username: string): Promise<string> {
  const normalized = `${ip}\n${username.trim().toLowerCase()}`;
  return hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(normalized)));
}

function retryAfterSeconds(until: Date, now: Date): number {
  return Math.max(1, Math.ceil((until.getTime() - now.getTime()) / 1000));
}

async function attemptRow(db: D1Database, identifierHash: string): Promise<LoginAttemptRow | null> {
  return db.prepare(
    "SELECT failed_count, window_started_at, blocked_until FROM admin_login_attempts WHERE identifier_hash = ?",
  ).bind(identifierHash).first<LoginAttemptRow>();
}

export async function getLoginLimit(
  db: D1Database,
  identifierHash: string,
  now = new Date(),
): Promise<LoginLimit> {
  const row = await attemptRow(db, identifierHash);
  if (!row?.blocked_until) return { limited: false, retryAfterSeconds: 0 };
  const blockedUntil = new Date(row.blocked_until);
  if (blockedUntil.getTime() <= now.getTime()) return { limited: false, retryAfterSeconds: 0 };
  return { limited: true, retryAfterSeconds: retryAfterSeconds(blockedUntil, now) };
}

export async function recordLoginFailure(
  db: D1Database,
  identifierHash: string,
  now = new Date(),
): Promise<LoginLimit> {
  const existingLimit = await getLoginLimit(db, identifierHash, now);
  if (existingLimit.limited) return existingLimit;

  const row = await attemptRow(db, identifierHash);
  const windowStartedAt = row ? new Date(row.window_started_at) : now;
  const withinWindow = row !== null && now.getTime() - windowStartedAt.getTime() < LOGIN_WINDOW_MS;
  const failedCount = withinWindow ? row.failed_count + 1 : 1;
  const nextWindowStartedAt = withinWindow ? windowStartedAt : now;
  const blockedUntil = failedCount >= LOGIN_FAILURE_LIMIT
    ? new Date(now.getTime() + LOGIN_BLOCK_MS)
    : null;

  await db.prepare(
    `INSERT INTO admin_login_attempts
      (identifier_hash, failed_count, window_started_at, blocked_until, updated_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(identifier_hash) DO UPDATE SET
      failed_count = excluded.failed_count,
      window_started_at = excluded.window_started_at,
      blocked_until = excluded.blocked_until,
      updated_at = excluded.updated_at`,
  ).bind(
    identifierHash,
    failedCount,
    nextWindowStartedAt.toISOString(),
    blockedUntil?.toISOString() ?? null,
    now.toISOString(),
  ).run();

  return blockedUntil
    ? { limited: true, retryAfterSeconds: retryAfterSeconds(blockedUntil, now) }
    : { limited: false, retryAfterSeconds: 0 };
}

export async function clearLoginFailures(db: D1Database, identifierHash: string): Promise<void> {
  await db.prepare("DELETE FROM admin_login_attempts WHERE identifier_hash = ?").bind(identifierHash).run();
}
