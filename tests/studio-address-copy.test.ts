import { existsSync } from "node:fs";
import { expect, it, vi } from "vitest";

it("copies the verified studio address with the provided clipboard writer", async () => {
  const modulePath = "../src/components/studio-address-copy";
  const sourcePath = "src/components/studio-address-copy.ts";

  expect(existsSync(sourcePath)).toBe(true);
  if (!existsSync(sourcePath)) return;

  const { copyStudioAddress, studioAddress } = await import(modulePath);
  const writeText = vi.fn().mockResolvedValue(undefined);

  expect(studioAddress).toBe("광주광역시 동구 문화전당로 29 (남동) 4층");
  await expect(copyStudioAddress({ writeText })).resolves.toBe(true);
  expect(writeText).toHaveBeenCalledWith(studioAddress);
});

it("reports a clipboard write failure", async () => {
  const sourcePath = "src/components/studio-address-copy.ts";

  expect(existsSync(sourcePath)).toBe(true);
  if (!existsSync(sourcePath)) return;

  const { copyStudioAddress } = await import("../src/components/studio-address-copy");
  const writeText = vi.fn().mockRejectedValue(new Error("denied"));

  await expect(copyStudioAddress({ writeText })).resolves.toBe(false);
});
