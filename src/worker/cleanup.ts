export function retentionCutoff(now = new Date()): string {
  const cutoff = new Date(now);
  cutoff.setUTCFullYear(cutoff.getUTCFullYear() - 1);
  return cutoff.toISOString();
}

export async function cleanupExpiredRecords(db: D1Database, now = new Date()): Promise<void> {
  const cutoff = retentionCutoff(now);
  await db.prepare(
    "DELETE FROM admin_sessions WHERE expires_at <= ?",
  ).bind(now.toISOString()).run();
  await db.prepare(
    "DELETE FROM admin_login_attempts WHERE updated_at < datetime(?, '-24 hours')",
  ).bind(now.toISOString()).run();
  await db.prepare(
    "DELETE FROM interaction_events WHERE created_at < datetime(?, '-180 days')",
  ).bind(now.toISOString()).run();
  await db.prepare(
    "DELETE FROM email_deliveries WHERE booking_id IN (SELECT id FROM space_bookings WHERE created_at < datetime(?))",
  ).bind(cutoff).run();
  await db.prepare(
    "DELETE FROM audit_logs WHERE entity_type = 'space_booking' AND entity_id IN (SELECT id FROM space_bookings WHERE created_at < datetime(?))",
  ).bind(cutoff).run();
  await db.prepare("DELETE FROM space_bookings WHERE created_at < datetime(?)").bind(cutoff).run();
}
