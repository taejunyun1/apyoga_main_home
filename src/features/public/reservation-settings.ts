import { useEffect, useState } from "react";

export const defaultNaverReservationUrl = "https://pcmap.place.naver.com/place/1046628757/ticket?entry=bmp";

function isNaverReservationUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && (url.hostname === "naver.com" || url.hostname.endsWith(".naver.com"));
  } catch {
    return false;
  }
}

export function reservationUrlFromPayload(payload: unknown): string {
  if (payload === null || typeof payload !== "object" || !("settings" in payload)) return defaultNaverReservationUrl;
  const settings = (payload as { settings?: unknown }).settings;
  if (settings === null || typeof settings !== "object") return defaultNaverReservationUrl;
  const url = (settings as { naverReservationUrl?: unknown }).naverReservationUrl;
  return isNaverReservationUrl(url) ? url : defaultNaverReservationUrl;
}

export function useReservationSettings(enabled: boolean): string {
  const [reservationUrl, setReservationUrl] = useState(defaultNaverReservationUrl);

  useEffect(() => {
    if (!enabled) return undefined;
    let current = true;
    fetch("/api/reservation-settings")
      .then((response) => response.ok ? response.json() : null)
      .then((payload) => { if (current) setReservationUrl(reservationUrlFromPayload(payload)); })
      .catch(() => { if (current) setReservationUrl(defaultNaverReservationUrl); });
    return () => { current = false; };
  }, [enabled]);

  return reservationUrl;
}
