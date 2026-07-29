import { describe, expect, it, vi } from "vitest";
import {
  SCHEDULE_IMAGE_MAX_BYTES,
  analyzeScheduleImage,
} from "../src/worker/schedule-image-import";
import { requiredSecretNames } from "../src/worker/env";
import { handleAdminClassesRequest } from "../src/worker/routes/admin-classes";

const validItems = [
  { weekday: 1, startTime: "06:10", title: "새벽요가 · 시은", displayOrder: 1 },
];

function pngFile(contents: BlobPart[] = [new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
])]): File {
  return new File(contents, "schedule.png", { type: "image/png" });
}

function openAiResponse(items: unknown, status = 200): Response {
  return Response.json({
    status: "completed",
    output: [{
      type: "message",
      status: "completed",
      content: [{ type: "output_text", text: JSON.stringify({ items }) }],
    }],
  }, { status });
}

function sessionDb(active: boolean): D1Database {
  return {
    prepare(query: string) {
      return {
        bind: (...values: unknown[]) => ({
          first: async () => query.includes("FROM admin_sessions") && active ? { id: values[0] } : null,
        }),
      } as unknown as D1PreparedStatement;
    },
  } as D1Database;
}

describe("schedule image analysis", () => {
  it("rejects a PDF without calling OpenAI", async () => {
    const fetcher = vi.fn<typeof fetch>();

    await expect(analyzeScheduleImage(
      new File(["x"], "schedule.pdf", { type: "application/pdf" }),
      "key",
      fetcher,
    )).rejects.toThrow("JPG, PNG 또는 WEBP");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("rejects an image whose bytes do not match its declared MIME type without calling OpenAI", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const spoofedPng = new File([new Uint8Array([0xff, 0xd8, 0xff])], "schedule.png", {
      type: "image/png",
    });

    await expect(analyzeScheduleImage(spoofedPng, "key", fetcher))
      .rejects.toThrow("JPG, PNG 또는 WEBP");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("rejects an empty or oversized image without calling OpenAI", async () => {
    const fetcher = vi.fn<typeof fetch>();

    await expect(analyzeScheduleImage(pngFile([]), "key", fetcher)).rejects.toThrow("5MB 이하");
    await expect(analyzeScheduleImage(
      pngFile([new Uint8Array(SCHEDULE_IMAGE_MAX_BYTES + 1)]),
      "key",
      fetcher,
    )).rejects.toThrow("5MB 이하");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("requires an API key without calling OpenAI", async () => {
    const fetcher = vi.fn<typeof fetch>();

    await expect(analyzeScheduleImage(pngFile(), "", fetcher)).rejects.toThrow("AI 분석 키");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("identifies an OpenAI rate limit instead of masking the failure", async () => {
    const rateLimited = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({ error: { message: "rate limit" } }, { status: 429 }),
    );

    await expect(analyzeScheduleImage(pngFile(), "key", rateLimited))
      .rejects.toThrow("AI 분석 한도에 도달했습니다. 잠시 후 다시 시도해 주세요.");
  });

  it("sends a non-persistent original-detail structured-output request", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(openAiResponse(validItems));

    await analyzeScheduleImage(pngFile(), "env-secret", fetcher);

    expect(fetcher).toHaveBeenCalledOnce();
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toBe("https://api.openai.com/v1/responses");
    expect((init?.headers as Record<string, string>).Authorization).toBe("Bearer env-secret");
    const body = JSON.parse(String(init?.body));
    expect(body.model).toBe("gpt-5.6-luna");
    expect(body.store).toBe(false);
    expect(body.input[0].content[1]).toMatchObject({
      type: "input_image",
      detail: "original",
    });
    expect(body.input[0].content[1].image_url).toMatch(/^data:image\/png;base64,/);
    expect(body.text.format).toMatchObject({
      type: "json_schema",
      strict: true,
    });
    expect(body.input[0].content[0].text).toContain(
      "weekday는 0(월요일)부터 6(일요일)",
    );
    expect(body.text.format.schema.properties.items.items.properties.weekday.description)
      .toBe("Repository weekday mapping: 0=Monday through 6=Sunday.");
    expect(body.text.format.schema.properties.items.maxItems).toBe(50);
  });

  it("returns validated items from the OpenAI JSON response", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(openAiResponse(validItems));

    await expect(analyzeScheduleImage(pngFile(), "key", fetcher)).resolves.toEqual(validItems);
  });

  it("returns AI schedule items ordered by weekday, display order, start time, and title", async () => {
    const items = [
      { weekday: 2, startTime: "09:00", title: "수요일 수업", displayOrder: 0 },
      { weekday: 0, startTime: "10:00", title: "월요일 늦은 수업", displayOrder: 1 },
      { weekday: 1, startTime: "08:00", title: "화요일 수업", displayOrder: 2 },
      { weekday: 0, startTime: "08:00", title: "월요일 이른 수업", displayOrder: 1 },
      { weekday: 0, startTime: "08:00", title: "가 수업", displayOrder: 1 },
      { weekday: 0, startTime: "08:00", title: "나 수업", displayOrder: 1 },
    ];
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(openAiResponse(items));

    await expect(analyzeScheduleImage(pngFile(), "key", fetcher)).resolves.toEqual([
      items[4],
      items[5],
      items[3],
      items[1],
      items[2],
      items[0],
    ]);
  });

  it.each([
    [{ weekday: 7, startTime: "06:10", title: "요가", displayOrder: 1 }],
    [{ weekday: 1, startTime: "6:10", title: "요가", displayOrder: 1 }],
    [{ weekday: 1, startTime: "06:10", title: "", displayOrder: 1 }],
    [{ weekday: 1, startTime: "06:10", title: "요가", displayOrder: 1.5 }],
  ])("rejects invalid AI output item %o", async (items) => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(openAiResponse(items));

    await expect(analyzeScheduleImage(pngFile(), "key", fetcher)).rejects.toThrow("분석 결과");
  });

  it("rejects more than 50 AI output items", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(openAiResponse(
      Array.from({ length: 51 }, (_, displayOrder) => ({
        weekday: 0,
        startTime: "06:10",
        title: "요가",
        displayOrder,
      })),
    ));

    await expect(analyzeScheduleImage(pngFile(), "key", fetcher))
      .rejects.toThrow("시간표는 최대 50개 항목만 적용할 수 있습니다.");
  });

  it("rejects incomplete or malformed OpenAI output", async () => {
    const incomplete = vi.fn<typeof fetch>().mockResolvedValue(Response.json({
      status: "incomplete",
      output: [],
    }));
    const malformed = vi.fn<typeof fetch>().mockResolvedValue(Response.json({
      status: "completed",
      output: [{
        type: "message",
        status: "completed",
        content: [{ type: "output_text", text: "not-json" }],
      }],
    }));

    await expect(analyzeScheduleImage(pngFile(), "key", incomplete)).rejects.toThrow("분석 결과");
    await expect(analyzeScheduleImage(pngFile(), "key", malformed)).rejects.toThrow("분석 결과");
  });
});

describe("schedule image import route", () => {
  const env = {
    DB: sessionDb(true),
    ASSETS: {} as Fetcher,
    RESEND_API_KEY: "",
    ADMIN_USERNAME: "",
    ADMIN_PASSWORD: "",
    TURNSTILE_SECRET_KEY: "",
    OPENAI_API_KEY: "env-secret",
    PUBLIC_TURNSTILE_SITE_KEY: "",
    ADMIN_NOTIFICATION_EMAIL: "",
    EMAIL_FROM: "",
    SITE_URL: "",
  };

  it("requires an active admin session before reading the image", async () => {
    const response = await handleAdminClassesRequest(new Request(
      "https://example.test/api/admin/classes/schedule/import",
      { method: "POST" },
    ), { ...env, DB: sessionDb(false) });

    expect(response?.status).toBe(401);
  });

  it("declares the OpenAI key as a Worker secret", () => {
    expect(requiredSecretNames).toContain("OPENAI_API_KEY");
  });

  it("rejects an authenticated request without one image", async () => {
    const form = new FormData();
    const response = await handleAdminClassesRequest(new Request(
      "https://example.test/api/admin/classes/schedule/import",
      {
        method: "POST",
        headers: { Cookie: "ap_space_admin=opaque" },
        body: form,
      },
    ), env);

    expect(response?.status).toBe(400);
    await expect(response?.json()).resolves.toEqual({ error: "시간표 이미지를 선택해 주세요." });
  });

  it("rejects more than one image", async () => {
    const form = new FormData();
    form.append("image", pngFile());
    form.append("image", pngFile(["another"]));
    const response = await handleAdminClassesRequest(new Request(
      "https://example.test/api/admin/classes/schedule/import",
      {
        method: "POST",
        headers: { Cookie: "ap_space_admin=opaque" },
        body: form,
      },
    ), env);

    expect(response?.status).toBe(400);
    await expect(response?.json()).resolves.toEqual({ error: "시간표 이미지는 한 장만 선택해 주세요." });
  });

  it("returns a safe JSON error when image analysis fails", async () => {
    const form = new FormData();
    form.append("image", pngFile());
    const response = await handleAdminClassesRequest(new Request(
      "https://example.test/api/admin/classes/schedule/import",
      {
        method: "POST",
        headers: { Cookie: "ap_space_admin=opaque" },
        body: form,
      },
    ), { ...env, OPENAI_API_KEY: "" });

    expect(response?.status).toBe(502);
    await expect(response?.json()).resolves.toEqual({ error: "AI 분석 키가 설정되지 않았습니다." });
  });
});
