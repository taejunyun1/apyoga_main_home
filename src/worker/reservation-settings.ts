export type ReservationSettings = {
  naverReservationUrl: string;
};

export const defaultReservationSettings: ReservationSettings = {
  naverReservationUrl: "https://pcmap.place.naver.com/place/1046628757/ticket?entry=bmp",
};

type ReservationSettingsRow = { naver_reservation_url?: unknown };

function isNaverReservationUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && (url.hostname === "naver.com" || url.hostname.endsWith(".naver.com"));
  } catch {
    return false;
  }
}

export function parseReservationSettings(input: unknown): ReservationSettings {
  if (input === null || typeof input !== "object" || Array.isArray(input)) throw new Error("Invalid reservation settings");
  const value = (input as Record<string, unknown>).naverReservationUrl;
  if (typeof value !== "string") throw new Error("Invalid reservation settings");
  const naverReservationUrl = value.trim();
  if (!naverReservationUrl || naverReservationUrl.length > 1000 || !isNaverReservationUrl(naverReservationUrl)) {
    throw new Error("Invalid reservation settings");
  }
  return { naverReservationUrl };
}

export function reservationUrlFromRecord(row: ReservationSettingsRow | null): string {
  const value = row?.naver_reservation_url;
  return typeof value === "string" && isNaverReservationUrl(value) ? value : defaultReservationSettings.naverReservationUrl;
}

export async function getReservationSettings(db: D1Database): Promise<ReservationSettings> {
  const row = await db.prepare("SELECT naver_reservation_url FROM reservation_settings WHERE id = 1").bind().first<ReservationSettingsRow>();
  return { naverReservationUrl: reservationUrlFromRecord(row) };
}

export async function saveReservationSettings(db: D1Database, input: unknown): Promise<ReservationSettings> {
  const settings = parseReservationSettings(input);
  await db.prepare(
    "INSERT INTO reservation_settings (id, naver_reservation_url, updated_at) VALUES (1, ?, CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET naver_reservation_url = excluded.naver_reservation_url, updated_at = CURRENT_TIMESTAMP",
  ).bind(settings.naverReservationUrl).run();
  return settings;
}
