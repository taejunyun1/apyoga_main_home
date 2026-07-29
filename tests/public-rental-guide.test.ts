import { expect, it } from "vitest";
import { groupRentalGuide } from "../src/features/public/rental-guide";

it("groups only available rental guide entries and keeps price absent until public", () => {
  expect(groupRentalGuide({ capacity: "12명", equipment: "요가 매트 10개", pricing: "시간당 50,000원" })).toEqual([
    {
      title: "공간 정보",
      entries: [
        { label: "수용 인원", value: "12명" },
        { label: "기본 제공", value: "요가 매트 10개" },
      ],
    },
    {
      title: "이용 안내",
      entries: [{ label: "대관 안내", value: "시간당 50,000원" }],
    },
  ]);
});
