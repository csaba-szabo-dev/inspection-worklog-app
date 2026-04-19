"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { ResendVerificationForm } from "@/components/auth/resend-verification-form";

type State = {
  email: string;
  password: string;
};

type LoginResponse = {
  error?: string;
  code?: string;
};

export function LoginForm() {
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirectTo") ?? "/dashboard";
  const verified = searchParams.get("verified");
  const [state, setState] = useState<State>({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showResend, setShowResend] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setShowResend(false);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(state)
      });

      const payload = (await response.json()) as LoginResponse;

      if (!response.ok) {
        if (payload.code === "EMAIL_NOT_VERIFIED") {
          setShowResend(true);
          setUnverifiedEmail(state.email.trim());
        }

        throw new Error(payload.error ?? "Nem sikerült a bejelentkezés.");
      }

      window.location.assign(redirectTo);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Nem sikerült a bejelentkezés.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      {verified === "1" ? (
        <p className="rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">
          Az e-mail-cím megerősítése sikeres. Most már bejelentkezhet.
        </p>
      ) : null}

      <div className="space-y-2">
        <label className="text-sm font-medium text-ink" htmlFor="email">
          E-mail cím
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          required
          value={state.email}
          onChange={(event) => setState((current) => ({ ...current, email: event.target.value }))}
          className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm transition focus:border-accent"
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-ink" htmlFor="password">
          Jelszó
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={state.password}
          onChange={(event) => setState((current) => ({ ...current, password: event.target.value }))}
          className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm transition focus:border-accent"
        />
      </div>

      {error ? <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-danger">{error}</p> : null}

      {showResend && unverifiedEmail ? <ResendVerificationForm email={unverifiedEmail} /> : null}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-white transition hover:bg-accentDark disabled:cursor-not-allowed disabled:opacity-70"
      >
        {loading ? "Bejelentkezés..." : "Bejelentkezés"}
      </button>

      <p className="text-sm text-steel">
        Még nincs fiókja?{" "}
        <Link href="/register" className="font-medium text-accent hover:text-accentDark">
          Hozzon létre egyet
        </Link>
      </p>
    </form>
  );
}
