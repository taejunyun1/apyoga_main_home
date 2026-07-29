import type { AdminRentalGuide, RentalGuide } from "../types";

type GuideField = "capacity" | "availableHours" | "equipment" | "locationNote" | "policyNote" | "pricing";
type GuideRow = Record<string, unknown>;

const fields: Array<{ name: GuideField; column: string; publicColumn: string; defaultPublic: boolean }> = [
  { name: "capacity", column: "capacity", publicColumn: "capacity_public", defaultPublic: true },
  { name: "availableHours", column: "available_hours", publicColumn: "available_hours_public", defaultPublic: true },
  { name: "equipment", column: "equipment", publicColumn: "equipment_public", defaultPublic: true },
  { name: "locationNote", column: "location_note", publicColumn: "location_note_public", defaultPublic: true },
  { name: "policyNote", column: "policy_note", publicColumn: "policy_note_public", defaultPublic: true },
  { name: "pricing", column: "pricing", publicColumn: "pricing_public", defaultPublic: false },
];

const guideSelect = `SELECT ${fields.flatMap(({ column, publicColumn }) => [column, publicColumn]).join(", ")} FROM space_rental_guide WHERE id = 1`;

function asText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function asPublic(value: unknown, fallback: boolean): boolean {
  return value === 1 || value === true ? true : value === 0 || value === false ? false : fallback;
}

function rowGuide(row: GuideRow | null): AdminRentalGuide {
  const guide = {} as AdminRentalGuide;
  for (const field of fields) {
    guide[field.name] = asText(row?.[field.column]);
    guide[`${field.name}Public`] = asPublic(row?.[field.publicColumn], field.defaultPublic);
  }
  return guide;
}

export function normalizeAdminRentalGuide(value: unknown): AdminRentalGuide {
  const input = value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
  const guide = {} as AdminRentalGuide;
  for (const field of fields) {
    const text = input[field.name];
    const visible = input[`${field.name}Public`];
    if (text !== undefined && (typeof text !== "string" || text.trim().length > 2000)) throw new Error("Invalid rental guide");
    if (visible !== undefined && typeof visible !== "boolean") throw new Error("Invalid rental guide");
    guide[field.name] = typeof text === "string" ? text.trim() : "";
    guide[`${field.name}Public`] = typeof visible === "boolean" ? visible : field.defaultPublic;
  }
  return guide;
}

export async function getAdminRentalGuide(db: D1Database): Promise<AdminRentalGuide> {
  return rowGuide(await db.prepare(guideSelect).bind().first<GuideRow>());
}

export async function getPublicRentalGuide(db: D1Database): Promise<RentalGuide> {
  const guide = rowGuide(await db.prepare(guideSelect).bind().first<GuideRow>());
  const publicGuide: RentalGuide = {};
  for (const field of fields) if (guide[field.name] && guide[`${field.name}Public`]) publicGuide[field.name] = guide[field.name];
  return publicGuide;
}

export async function saveRentalGuide(db: D1Database, value: unknown): Promise<AdminRentalGuide> {
  const guide = normalizeAdminRentalGuide(value);
  const columns = fields.flatMap(({ column, publicColumn }) => [column, publicColumn]);
  const values = fields.flatMap(({ name }) => [guide[name], Number(guide[`${name}Public`])]);
  await db.prepare(`UPDATE space_rental_guide SET ${columns.map((column) => `${column} = ?`).join(", ")}, updated_at = CURRENT_TIMESTAMP WHERE id = 1`).bind(...values).run();
  return guide;
}
