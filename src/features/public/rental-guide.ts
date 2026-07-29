import { useEffect, useState } from "react";
import type { RentalGuide } from "../../types";

export type RentalGuideGroup = { title: string; entries: Array<{ label: string; value: string }> };

function entries(guide: RentalGuide, values: Array<[keyof RentalGuide, string]>): Array<{ label: string; value: string }> {
  return values.flatMap(([key, label]) => guide[key] ? [{ label, value: guide[key] ?? "" }] : []);
}

export function groupRentalGuide(guide: RentalGuide): RentalGuideGroup[] {
  const space = entries(guide, [["capacity", "수용 인원"], ["equipment", "기본 제공"]]);
  const use = entries(guide, [["availableHours", "이용 가능 시간"], ["locationNote", "위치 안내"], ["policyNote", "이용·취소 안내"], ["pricing", "대관 안내"]]);
  return [
    ...(space.length ? [{ title: "공간 정보", entries: space }] : []),
    ...(use.length ? [{ title: "이용 안내", entries: use }] : []),
  ];
}

export async function loadPublicRentalGuide(request: typeof fetch = fetch): Promise<RentalGuide> {
  try {
    const response = await request("/api/space/guide");
    if (!response.ok) return {};
    const payload = await response.json() as { guide?: unknown };
    if (!payload.guide || typeof payload.guide !== "object" || Array.isArray(payload.guide)) return {};
    return Object.fromEntries(Object.entries(payload.guide).filter(([, value]) => typeof value === "string")) as RentalGuide;
  } catch { return {}; }
}

export function usePublicRentalGuide(): RentalGuide {
  const [guide, setGuide] = useState<RentalGuide>({});
  useEffect(() => {
    let active = true;
    void loadPublicRentalGuide().then((next) => { if (active) setGuide(next); });
    return () => { active = false; };
  }, []);
  return guide;
}
