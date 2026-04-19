"use client";

import { useState } from "react";

type ResendVerificationFormProps = {
  email: string;
};

type ResendResponse = {
  message?: string;
  error?: string;
  verificationUrl?: string;
};

export function ResendVerificationForm({ email }: ResendVerificationFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [verificationUrl, setVerificationUrl] = useState<string | null>(null);

  async function handleResend() {
    setIsSubmitting(true);
    setError(null);
    setSuccess(null);
    setVerificationUrl(null);

    try {
      const response = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ email })
      });

      const payload = (await response.json()) as ResendResponse;

      if (!response.ok) {
        throw new Error(payload.error ?? "Nem sikerült újraküldeni a megerősítő e-mailt.");
      }

      setSuccess(payload.message ?? "Új megerősítő e-mailt küldtünk.");
      setVerificationUrl(payload.verificationUrl ?? null);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Nem sikerült újraküldeni a megerősítő e-mailt."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <p className="text-sm text-steel">
        Nem érkezett meg az e-mail a <span className="font-medium text-ink">{email}</span> címre?
      </p>

      <button
        type="button"
        onClick={handleResend}
        disabled={isSubmitting}
        className="rounded-xl border border-accent px-4 py-2 text-sm font-semibold text-accent transition hover:bg-accent hover:text-white disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isSubmitting ? "Küldés..." : "Megerősítő e-mail újraküldése"}
      </button>

      {error ? <p className="text-sm text-danger">{error}</p> : null}
      {success ? <p className="text-sm text-green-700">{success}</p> : null}

      {verificationUrl ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <p className="font-medium">Fejlesztői mód: valódi e-mail helyett ezt a linket nyissa meg.</p>
            <a href={verificationUrl} className="mt-2 block break-all text-accent underline">
              {verificationUrl}
            </a>
          </div>
        ) : null}
    </div>
  );
}
