export interface ScheduleImportItem {
  weekday: number;
  startTime: string;
  title: string;
  displayOrder: number;
}

export const SCHEDULE_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const SCHEDULE_IMAGE_MAX_ITEMS = 50;

const acceptedImageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const validTime = /^([01]\d|2[0-3]):[0-5]\d$/;

const scheduleImportSchema = {
  type: "object",
  additionalProperties: false,
  required: ["items"],
  properties: {
    items: {
      type: "array",
      maxItems: SCHEDULE_IMAGE_MAX_ITEMS,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["weekday", "startTime", "title", "displayOrder"],
        properties: {
          weekday: {
            type: "integer",
            minimum: 0,
            maximum: 6,
            description: "Repository weekday mapping: 0=Monday through 6=Sunday.",
          },
          startTime: { type: "string", pattern: "^([01]\\d|2[0-3]):[0-5]\\d$" },
          title: { type: "string", minLength: 1, maxLength: 120 },
          displayOrder: { type: "integer" },
        },
      },
    },
  },
} as const;

function toBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

function hasMatchingImageSignature(type: string, bytes: Uint8Array): boolean {
  if (type === "image/jpeg") {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (type === "image/png") {
    return bytes.length >= 8
      && bytes[0] === 0x89
      && bytes[1] === 0x50
      && bytes[2] === 0x4e
      && bytes[3] === 0x47
      && bytes[4] === 0x0d
      && bytes[5] === 0x0a
      && bytes[6] === 0x1a
      && bytes[7] === 0x0a;
  }
  return bytes.length >= 12
    && bytes[0] === 0x52
    && bytes[1] === 0x49
    && bytes[2] === 0x46
    && bytes[3] === 0x46
    && bytes[8] === 0x57
    && bytes[9] === 0x45
    && bytes[10] === 0x42
    && bytes[11] === 0x50;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validateItem(value: unknown): ScheduleImportItem {
  if (!isRecord(value)
    || !Number.isInteger(value.weekday)
    || (value.weekday as number) < 0
    || (value.weekday as number) > 6
    || typeof value.startTime !== "string"
    || !validTime.test(value.startTime)
    || typeof value.title !== "string"
    || value.title.trim().length < 1
    || value.title.length > 120
    || !Number.isInteger(value.displayOrder)) {
    throw new Error("AI 분석 결과가 올바르지 않습니다.");
  }
  return {
    weekday: value.weekday as number,
    startTime: value.startTime,
    title: value.title,
    displayOrder: value.displayOrder as number,
  };
}

function compareText(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function openAiAnalysisFailureMessage(status: number): string {
  if (status === 401 || status === 403) return "AI 분석 키 권한을 확인해 주세요.";
  if (status === 429) return "AI 분석 한도에 도달했습니다. 잠시 후 다시 시도해 주세요.";
  return "AI 이미지 분석에 실패했습니다.";
}

function completedOutputText(response: unknown): string {
  if (!isRecord(response) || response.status !== "completed" || !Array.isArray(response.output)) {
    throw new Error("AI 분석 결과가 올바르지 않습니다.");
  }
  const texts = response.output.flatMap((output) => {
    if (!isRecord(output)
      || output.type !== "message"
      || output.status !== "completed"
      || !Array.isArray(output.content)) {
      return [];
    }
    return output.content.flatMap((content) =>
      isRecord(content) && content.type === "output_text" && typeof content.text === "string"
        ? [content.text]
        : []);
  });
  if (texts.length !== 1) throw new Error("AI 분석 결과가 올바르지 않습니다.");
  return texts[0];
}

export async function analyzeScheduleImage(
  file: File,
  apiKey: string,
  fetcher: typeof fetch = fetch,
): Promise<ScheduleImportItem[]> {
  if (!acceptedImageTypes.has(file.type)) {
    throw new Error("JPG, PNG 또는 WEBP 이미지만 올릴 수 있습니다.");
  }
  if (file.size === 0 || file.size > SCHEDULE_IMAGE_MAX_BYTES) {
    throw new Error("이미지는 5MB 이하만 올릴 수 있습니다.");
  }
  if (!apiKey) throw new Error("AI 분석 키가 설정되지 않았습니다.");

  const imageBytes = new Uint8Array(await file.arrayBuffer());
  if (!hasMatchingImageSignature(file.type, imageBytes)) {
    throw new Error("JPG, PNG 또는 WEBP 이미지만 올릴 수 있습니다.");
  }
  const response = await fetcher("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-5.6-luna",
      store: false,
      input: [{
        role: "user",
        content: [
          {
            type: "input_text",
            text: [
              "이미지에서 요가 시간표 항목을 읽으세요.",
              "읽을 수 없거나 모호한 항목은 생략하고 값을 추측하거나 만들어 내지 마세요.",
              "weekday는 0(월요일)부터 6(일요일), startTime은 HH:MM, title은 1~120자, displayOrder는 정수로만 반환하세요.",
            ].join(" "),
          },
          {
            type: "input_image",
            image_url: `data:${file.type};base64,${toBase64(imageBytes)}`,
            detail: "original",
          },
        ],
      }],
      text: {
        format: {
          type: "json_schema",
          name: "schedule_import",
          strict: true,
          schema: scheduleImportSchema,
        },
      },
    }),
  });

  if (!response.ok) throw new Error(openAiAnalysisFailureMessage(response.status));

  let parsed: unknown;
  try {
    parsed = JSON.parse(completedOutputText(await response.json()));
  } catch (error) {
    if (error instanceof Error && error.message === "AI 분석 결과가 올바르지 않습니다.") throw error;
    throw new Error("AI 분석 결과가 올바르지 않습니다.");
  }
  if (!isRecord(parsed) || !Array.isArray(parsed.items)) {
    throw new Error("AI 분석 결과가 올바르지 않습니다.");
  }
  if (parsed.items.length > SCHEDULE_IMAGE_MAX_ITEMS) {
    throw new Error("시간표는 최대 50개 항목만 적용할 수 있습니다.");
  }
  return [...parsed.items.map(validateItem)].sort((left, right) =>
    left.weekday - right.weekday
    || left.displayOrder - right.displayOrder
    || compareText(left.startTime, right.startTime)
    || compareText(left.title, right.title));
}
