import { expect, it } from "vitest";
import { cycleRentalPhoto, getRentalSwipeDirection } from "../src/components/rental-carousel";

it("cycles rental photos in both directions", () => {
  expect(cycleRentalPhoto(3, 1, 4)).toBe(0);
  expect(cycleRentalPhoto(0, -1, 4)).toBe(3);
});

it("only treats a deliberate horizontal drag as a swipe", () => {
  expect(getRentalSwipeDirection(200, 140)).toBe(1);
  expect(getRentalSwipeDirection(140, 200)).toBe(-1);
  expect(getRentalSwipeDirection(200, 184)).toBe(0);
});
