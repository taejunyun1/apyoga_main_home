import { useEffect, useRef, useState, type FormEvent } from "react";

export const turnstileScriptUrl = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

declare global {
  interface Window {
    turnstile?: {
      render: (element: HTMLElement, options: {
        sitekey: string;
        callback: (token: string) => void;
        "error-callback": () => boolean;
        "expired-callback": () => void;
        "timeout-callback": () => void;
        action: "turnstile-spin-v1";
        appearance: "always";
        size: "flexible";
        theme: "light";
        retry: "auto";
        "retry-interval": number;
        "refresh-expired": "auto";
        "refresh-timeout": "auto";
      }) => string;
      reset: (widgetId: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

export const turnstileRenderOptions = {
  action: "turnstile-spin-v1" as const,
  appearance: "always" as const,
  size: "flexible" as const,
  theme: "light" as const,
  retry: "auto" as const,
  "retry-interval": 1_500,
  "refresh-expired": "auto" as const,
  "refresh-timeout": "auto" as const,
};

export function isTurnstileSubmissionReady(siteKey: string, token: string): boolean {
  return Boolean(siteKey && token);
}

function loadTurnstile(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${turnstileScriptUrl}"]`);
    if (existing?.dataset.turnstileFailed === "true") existing.remove();
    else if (existing) { existing.addEventListener("load", () => resolve(), { once: true }); existing.addEventListener("error", () => reject(new Error("Turnstile load failed")), { once: true }); return; }
    const script = document.createElement("script");
    script.src = turnstileScriptUrl;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => { script.dataset.turnstileFailed = "true"; script.remove(); reject(new Error("Turnstile load failed")); };
    document.head.appendChild(script);
  });
}

export async function retryTurnstileLoad(load: () => Promise<void>, wait: () => Promise<void> = async () => undefined): Promise<void> {
  try {
    await load();
  } catch {
    await wait();
    await load();
  }
}

export const spaceBookingFieldNames = [
  "name",
  "phone",
  "email",
  "guestCount",
  "purpose",
  "requestMessage",
  "privacyConsent",
  "termsConsent",
  "turnstileToken",
  "website",
] as const;

type SpaceBookingFormProps = {
  bookingDate: string;
  timeSlotId: string;
  onSubmitted: () => void;
};

type SubmissionState = "idle" | "submitting" | "success" | "error";
type TurnstileState = "loading" | "ready" | "error";

export function getTurnstileStatusMessage(state: TurnstileState): string {
  if (state === "ready") return "보안 확인 완료";
  if (state === "error") return "보안 확인을 불러오지 못했습니다. 페이지를 새로고침해 주세요.";
  return "보안 확인 중…";
}

export function SpaceBookingForm({ bookingDate, timeSlotId, onSubmitted }: SpaceBookingFormProps) {
  const [state, setState] = useState<SubmissionState>("idle");
  const [message, setMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [turnstileSiteKey, setTurnstileSiteKey] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileState, setTurnstileState] = useState<TurnstileState>("loading");
  const turnstileElement = useRef<HTMLDivElement>(null);
  const turnstileWidgetId = useRef<string | undefined>(undefined);

  useEffect(() => {
    let active = true;
    fetch("/api/space/config").then(async (response): Promise<{ turnstileSiteKey?: unknown }> => response.ok ? response.json() as Promise<{ turnstileSiteKey?: unknown }> : {}).then((config) => {
      if (!active) return;
      if (typeof config.turnstileSiteKey === "string" && config.turnstileSiteKey) setTurnstileSiteKey(config.turnstileSiteKey);
      else setTurnstileState("error");
    }).catch(() => { if (active) setTurnstileState("error"); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!turnstileSiteKey || !turnstileElement.current) return;
    let active = true;
    setTurnstileToken("");
    setTurnstileState("loading");

    void retryTurnstileLoad(loadTurnstile, () => new Promise((resolve) => window.setTimeout(resolve, 300))).then(() => {
      if (!active || !turnstileElement.current || !window.turnstile) return;
      turnstileWidgetId.current = window.turnstile.render(turnstileElement.current, {
        sitekey: turnstileSiteKey,
        ...turnstileRenderOptions,
        callback: (token) => { if (active) { setTurnstileToken(token); setTurnstileState("ready"); } },
        "error-callback": () => {
          if (active) {
            setTurnstileToken("");
            setTurnstileState("error");
          }
          return false;
        },
        "expired-callback": () => { if (active) { setTurnstileToken(""); setTurnstileState("loading"); } },
        "timeout-callback": () => { if (active) { setTurnstileToken(""); setTurnstileState("error"); } },
      });
    }).catch(() => { if (active) setTurnstileState("error"); });
    return () => {
      active = false;
      if (turnstileWidgetId.current && window.turnstile) window.turnstile.remove(turnstileWidgetId.current);
      turnstileWidgetId.current = undefined;
    };
  }, [turnstileSiteKey]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!timeSlotId) {
      setState("error");
      setMessage("대관 시간을 먼저 선택해 주세요.");
      return;
    }

    const form = event.currentTarget;
    const errors: Record<string, string> = {};
    const requiredFields = ["name", "phone", "email", "guestCount", "purpose", "privacyConsent", "termsConsent"];
    for (const name of requiredFields) {
      const field = form.elements.namedItem(name) as HTMLInputElement | null;
      if (!field?.checkValidity()) errors[name] = "필수 항목을 확인해 주세요.";
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setState("error");
      setMessage("입력 내용을 확인해 주세요.");
      return;
    }
    if (!isTurnstileSubmissionReady(turnstileSiteKey, turnstileToken)) {
      setState("error");
      setMessage(turnstileState === "error" ? "보안 확인을 연결하지 못했습니다. 잠시 후 다시 시도해 주세요." : "보안 확인이 완료될 때까지 잠시 기다려 주세요.");
      return;
    }
    setFieldErrors({});
    const data = new FormData(form);
    const payload = {
      name: String(data.get("name") ?? ""),
      phone: String(data.get("phone") ?? ""),
      email: String(data.get("email") ?? ""),
      guestCount: Number(data.get("guestCount")),
      purpose: String(data.get("purpose") ?? ""),
      requestMessage: String(data.get("requestMessage") ?? ""),
      privacyConsent: data.get("privacyConsent") === "on",
      termsConsent: data.get("termsConsent") === "on",
      turnstileToken,
      website: String(data.get("website") ?? ""),
      bookingDate,
      timeSlotId,
    };

    setState("submitting");
    setMessage("신청을 보내고 있습니다.");
    try {
      const response = await fetch("/api/space/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null) as { error?: unknown } | null;
        throw new Error(typeof body?.error === "string" ? body.error : "신청을 완료하지 못했습니다.");
      }
      form.reset();
      setState("success");
      setMessage("대관 신청을 접수했습니다. 확인 후 이메일로 안내해 드립니다.");
      onSubmitted();
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "신청을 완료하지 못했습니다. 다시 시도해 주세요.");
    }
  }

  const turnstileStatus = getTurnstileStatusMessage(turnstileState);
  const turnstileReady = isTurnstileSubmissionReady(turnstileSiteKey, turnstileToken);

  return (
    <form className="space-booking-form" onSubmit={submit} noValidate>
      <p className="rental-eyebrow">REQUEST DETAILS</p>
      <h2>신청 정보</h2>
      <input type="hidden" name="turnstileToken" value={turnstileToken} readOnly />
      <div className={`turnstile-placeholder is-${turnstileState}`} aria-label="보안 확인">
        <div className="turnstile-placeholder__label"><span>보안 확인</span><small aria-live="polite">{turnstileStatus}</small></div>
        <div className="turnstile-placeholder__widget" ref={turnstileElement} />
      </div>
      <div className="space-booking-form__summary">
        <span>선택 날짜</span><strong>{bookingDate}</strong>
        <span>선택 시간</span><strong>{timeSlotId ? "선택 완료" : "시간을 선택해 주세요"}</strong>
      </div>
      <div className="space-booking-form__fields">
        <label>이름<input name="name" autoComplete="name" required minLength={2} maxLength={80} aria-describedby={fieldErrors.name ? "name-error" : undefined} />{fieldErrors.name && <span id="name-error" className="form-inline-error">{fieldErrors.name}</span>}</label>
        <label>연락처<input name="phone" autoComplete="tel" inputMode="tel" required minLength={8} maxLength={24} aria-describedby={fieldErrors.phone ? "phone-error" : undefined} />{fieldErrors.phone && <span id="phone-error" className="form-inline-error">{fieldErrors.phone}</span>}</label>
        <label>이메일<input name="email" type="email" autoComplete="email" required aria-describedby={fieldErrors.email ? "email-error" : undefined} />{fieldErrors.email && <span id="email-error" className="form-inline-error">{fieldErrors.email}</span>}</label>
        <label>예상 인원<input name="guestCount" type="number" min="1" max="100" required aria-describedby={fieldErrors.guestCount ? "guest-count-error" : undefined} />{fieldErrors.guestCount && <span id="guest-count-error" className="form-inline-error">{fieldErrors.guestCount}</span>}</label>
        <label className="space-booking-form__wide">대관 목적<input name="purpose" required minLength={2} maxLength={240} aria-describedby={fieldErrors.purpose ? "purpose-error" : undefined} />{fieldErrors.purpose && <span id="purpose-error" className="form-inline-error">{fieldErrors.purpose}</span>}</label>
        <label className="space-booking-form__wide">요청 사항<textarea name="requestMessage" rows={4} maxLength={2000} /></label>
      </div>
      <label className="space-booking-form__honeypot" aria-hidden="true">
        웹사이트<input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <fieldset className="space-booking-form__consents">
        <legend>필수 동의</legend>
        <label><input name="privacyConsent" type="checkbox" required aria-describedby={fieldErrors.privacyConsent ? "privacy-error" : undefined} /> 개인정보 수집 및 이용에 동의합니다.</label>
        {fieldErrors.privacyConsent && <span id="privacy-error" className="form-inline-error">{fieldErrors.privacyConsent}</span>}
        <label><input name="termsConsent" type="checkbox" required aria-describedby={fieldErrors.termsConsent ? "terms-error" : undefined} /> 대관 신청 안내 및 운영 정책에 동의합니다.</label>
        {fieldErrors.termsConsent && <span id="terms-error" className="form-inline-error">{fieldErrors.termsConsent}</span>}
      </fieldset>
      <p className={`form-status${state === "error" ? " is-error" : ""}`} role="status" aria-live="polite">{message}</p>
      <button className="rental-submit" type="submit" disabled={state === "submitting" || !turnstileReady}>
        {state === "submitting" ? "신청을 보내는 중" : "대관 신청 보내기"} <span aria-hidden="true">↗</span>
      </button>
    </form>
  );
}
