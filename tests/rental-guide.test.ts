import { describe, expect, it } from "vitest";
import { getPublicRentalGuide, normalizeAdminRentalGuide } from "../src/worker/rental-guide";

function dbWithGuide(row: Record<string, unknown> | null): D1Database {
  return {
    prepare() {
      return {
        bind() {
          return { first: async () => row };
        },
      } as D1PreparedStatement;
    },
  } as unknown as D1Database;
}

describe("rental guide", () => {
  it("omits private and empty guide fields from the public response", async () => {
    await expect(getPublicRentalGuide(dbWithGuide({
      capacity: "12명",
      capacity_public: 1,
      available_hours: "",
      available_hours_public: 1,
      equipment: "프로젝터",
      equipment_public: 0,
      location_note: "서울시",
      location_note_public: 1,
      policy_note: "",
      policy_note_public: 1,
      pricing: "시간당 50,000원",
      pricing_public: 0,
    }))).resolves.toEqual({ capacity: "12명", locationNote: "서울시" });
  });

  it("keeps price private by default when an admin guide payload is incomplete", () => {
    expect(normalizeAdminRentalGuide({ capacity: "12명", capacityPublic: true })).toMatchObject({
      capacity: "12명",
      capacityPublic: true,
      pricing: "",
      pricingPublic: false,
    });
  });

  it("rejects an invalid public toggle", () => {
    expect(() => normalizeAdminRentalGuide({ capacity: "12명", capacityPublic: "yes" })).toThrow("Invalid rental guide");
  });
});
