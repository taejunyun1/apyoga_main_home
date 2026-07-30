import { useState } from "react";
import type { FormEvent } from "react";

const adminPasswordMaxLength = 14;

type AdminLoginPageProps = {
  onAuthenticated: () => void;
};

export function AdminLoginPage({ onAuthenticated }: AdminLoginPageProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(undefined);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ username, password }),
      });
      if (response.status === 429) {
        throw new Error("로그인 시도가 많습니다. 잠시 후 다시 시도해 주세요.");
      }
      if (!response.ok) throw new Error("ID 또는 비밀번호를 확인해 주세요.");
      onAuthenticated();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "로그인할 수 없습니다.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="admin-login">
      <a href="/" className="admin-login__brand">A.P YOGA</a>
      <form className="admin-login__form" onSubmit={submit}>
        <p className="rental-eyebrow">SPACE RENTAL / ADMIN</p>
        <h1>운영자 로그인</h1>
        <label>
          ID
          <input autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required />
        </label>
        <label>
          비밀번호
          <input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required maxLength={adminPasswordMaxLength} />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="admin-primary-button" type="submit" disabled={submitting}>
          {submitting ? "확인 중" : "로그인"}<span>↗</span>
        </button>
      </form>
    </main>
  );
}
