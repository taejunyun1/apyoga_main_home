export function cycleRentalPhoto(currentIndex: number, direction: -1 | 1, count: number): number {
  if (count <= 0) return 0;
  return (currentIndex + direction + count) % count;
}

export function getRentalSwipeDirection(startX: number, endX: number, threshold = 40): -1 | 0 | 1 {
  if (startX - endX >= threshold) return 1;
  if (endX - startX >= threshold) return -1;
  return 0;
}
