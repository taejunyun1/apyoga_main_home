export const requiredSecretNames = [
  "RESEND_API_KEY",
  "ADMIN_EMAIL",
  "ADMIN_PASSWORD_HASH",
  "SESSION_SECRET",
  "TURNSTILE_SECRET_KEY",
] as const;

export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  RESEND_API_KEY: string;
  ADMIN_EMAIL: string;
  ADMIN_PASSWORD_HASH: string;
  SESSION_SECRET: string;
  TURNSTILE_SECRET_KEY: string;
  PUBLIC_TURNSTILE_SITE_KEY: string;
  ADMIN_NOTIFICATION_EMAIL: string;
  EMAIL_FROM: string;
  SITE_URL: string;
}
