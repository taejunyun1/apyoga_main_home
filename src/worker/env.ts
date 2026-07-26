export const requiredSecretNames = [
  "RESEND_API_KEY",
  "ADMIN_USERNAME",
  "ADMIN_PASSWORD_HASH",
  "TURNSTILE_SECRET_KEY",
] as const;

export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  RESEND_API_KEY: string;
  ADMIN_USERNAME: string;
  ADMIN_PASSWORD_HASH: string;
  TURNSTILE_SECRET_KEY: string;
  PUBLIC_TURNSTILE_SITE_KEY: string;
  ADMIN_NOTIFICATION_EMAIL: string;
  EMAIL_FROM: string;
  SITE_URL: string;
}
