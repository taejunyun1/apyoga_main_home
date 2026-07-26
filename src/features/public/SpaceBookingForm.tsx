import { useEffect, useRef, useState, type FormEvent } from "react";

export const turnstileScriptUrl = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

declare global {
  interface Window {
    turnstile?: {
      render: (element: HTMLElement, options: { sitekey: string; callback: (token: string) => void; "error-callback": () => void; "expired-callback": () => void }) => string;
      remove: (widgetId: string) => void;
    };
  }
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

export function SpaceBookingForm({ bookingDate, timeSlotId, onSubmitted }: SpaceBookingFormProps) {
  const [state, setState] = useState<SubmissionState>("idle");
  const [message, setMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [turnstileSiteKey, setTurnstileSiteKey] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const turnstileElement = useRef<HTMLDivElement>(null);
  const turnstileWidgetId = useRef<string | undefined>(undefined);

  useEffect(() => {
    let active = true;
    fetch("/api/space/config").then(async (response): Promise<{ turnstileSiteKey?: unknown }> => response.ok ? response.json() as Promise<{ turnstileSiteKey?: unknown }> : {}).then((config) => {
      if (active && typeof config.turnstileSiteKey === "string") setTurnstileSiteKey(config.turnstileSiteKey);
    }).catch(() => undefined);
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!turnstileSiteKey || !turnstileElement.current) return;
    let active = true;
    void retryTurnstileLoad(loadTurnstile, () => new Promise((resolve) => window.setTimeout(resolve, 300))).then(() => {
      if (!active || !turnstileElement.current || !window.turnstile) return;
      turnstileWidgetId.current = window.turnstile.render(turnstileElement.current, {
        sitekey: turnstileSiteKey,
        callback: setTurnstileToken,
        "error-callback": () => setTurnstileToken(""),
        "expired-callback": () => setTurnstileToken(""),
      });
    }).catch(() => setMessage("보안 확인을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요."));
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
    if (turnstileSiteKey && !turnstileToken) {
      setState("error");
      setMessage("보안 확인을 완료해 주세요.");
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

  return (
    <form className="space-booking-form" onSubmit={submit} noValidate>
      <p className="rental-eyebrow">REQUEST DETAILS</p>
      <h2>신청 정보</h2>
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
      <input type="hidden" name="turnstileToken" value={turnstileToken} readOnly />
      <div className="turnstile-placeholder" aria-label="보안 확인">
        <span>보안 확인</span><div ref={turnstileElement} />{!turnstileSiteKey && <small>신청 보호 기능이 자동으로 적용됩니다.</small>}
      </div>
      <fieldset className="space-booking-form__consents">
        <legend>필수 동의</legend>
        <label><input name="privacyConsent" type="checkbox" required aria-describedby={fieldErrors.privacyConsent ? "privacy-error" : undefined} /> 개인정보 수집 및 이용에 동의합니다.</label>
        {fieldErrors.privacyConsent && <span id="privacy-error" className="form-inline-error">{fieldErrors.privacyConsent}</span>}
        <label><input name="termsConsent" type="checkbox" required aria-describedby={fieldErrors.termsConsent ? "terms-error" : undefined} /> 대관 신청 안내 및 운영 정책에 동의합니다.</label>
        {fieldErrors.termsConsent && <span id="terms-error" className="form-inline-error">{fieldErrors.termsConsent}</span>}
      </fieldset>
      <p className={`form-status${state === "error" ? " is-error" : ""}`} role="status" aria-live="polite">{message}</p>
      <button className="rental-submit" type="submit" disabled={state === "submitting"}>
        {state === "submitting" ? "신청을 보내는 중" : "대관 신청 보내기"} <span aria-hidden="true">↗</span>
      </button>
    </form>
  );
}
