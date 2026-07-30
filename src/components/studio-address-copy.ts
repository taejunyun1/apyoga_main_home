export const studioAddress = "광주광역시 동구 문화전당로 29 (남동) 4층";

type ClipboardWriter = Pick<Clipboard, "writeText">;

function copyWithLegacySelection(text: string): boolean {
  if (typeof document === "undefined") return false;

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();

  const copied = document.execCommand("copy");
  textarea.remove();
  return copied;
}

export async function copyStudioAddress(
  clipboard: ClipboardWriter | undefined =
    typeof navigator !== "undefined" ? navigator.clipboard : undefined,
): Promise<boolean> {
  try {
    if (clipboard) {
      await clipboard.writeText(studioAddress);
      return true;
    }

    return copyWithLegacySelection(studioAddress);
  } catch {
    return false;
  }
}
