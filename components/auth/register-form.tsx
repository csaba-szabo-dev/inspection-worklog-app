"use client";

import { useEffect, useState } from "react";

type RegisterResponse = {
  success?: boolean;
  message?: string;
  error?: string;
  nextStepUrl?: string;
};

export function RegisterForm() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    console.log("RegisterForm hydrated");
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.stopPropagation();

    setError(null);
    setSuccess(null);
    setIsSubmitting(true);

    try {
      const normalizedEmail = email.trim();

      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: normalizedEmail,
          password
        })
      });

      const data = (await response.json()) as RegisterResponse;

      console.log("Register response status:", response.status);
      console.log("Register response body:", data);

      if (!response.ok) {
        throw new Error(data.error || data.message || "A regisztráció sikertelen.");
      }

      setSuccess(data.message || "A regisztráció sikeres.");
      setFullName("");
      setEmail("");
      setPassword("");

      window.location.assign(
        data.nextStepUrl ?? `/verify-email/sent?email=${encodeURIComponent(normalizedEmail)}`
      );
    } catch (submitError) {
      const message =
        submitError instanceof Error ? submitError.message : "Hiba történt a regisztráció során.";

      console.error("Register error:", message);
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div className="space-y-2">
        <label className="text-sm font-medium text-ink" htmlFor="fullName">
          Teljes név
        </label>
        <input
          id="fullName"
          name="fullName"
          type="text"
          autoComplete="name"
          required
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm transition focus:border-accent"
          disabled={isSubmitting}
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-ink" htmlFor="email">
          E-mail cím
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm transition focus:border-accent"
          disabled={isSubmitting}
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-ink" htmlFor="password">
          Jelszó
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm transition focus:border-accent"
          disabled={isSubmitting}
        />
      </div>

      {error ? <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-danger">{error}</p> : null}
      {success ? (
        <p className="rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">{success}</p>
      ) : null}

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-white transition hover:bg-accentDark disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isSubmitting ? "Fiók létrehozása..." : "Fiók létrehozása"}
      </button>
    </form>
  );
}
