"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, KeyRound } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [emailConfigured, setEmailConfigured] = useState(true);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not process request.");
        setLoading(false);
        return;
      }
      setEmailConfigured(data.emailConfigured !== false);
      setSubmitted(true);
      setLoading(false);
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0B0B0F] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#14141B] p-8 shadow-2xl">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
        </Link>

        {submitted ? (
          <div className="mt-6 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
            <h1 className="mt-3 text-xl font-bold text-white">Check Your Email</h1>
            <p className="mt-2 text-xs leading-relaxed text-zinc-400">
              If an account exists for <strong className="text-zinc-200">{email}</strong>, a
              single-use password reset link (valid for 15 minutes) has been sent.
            </p>
            {!emailConfigured && (
              <p className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-300">
                Note: Email delivery (`RESEND_API_KEY`) is not configured on this server yet, so
                outbound reset emails are currently suppressed for security.
              </p>
            )}
            <Link
              href="/login"
              className="mt-6 inline-block rounded-lg bg-[#E50914] px-5 py-2.5 text-xs font-bold text-white"
            >
              Return to Sign In
            </Link>
          </div>
        ) : (
          <>
            <div className="mt-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#E50914]/15 text-[#E50914]">
                <KeyRound className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">Reset Your Password</h1>
                <p className="text-xs text-zinc-400">Enter your registered NetStudy email</p>
              </div>
            </div>

            {error && (
              <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="reset-email"
                  className="mb-1.5 block text-xs font-medium text-zinc-300"
                >
                  Email Address
                </label>
                <input
                  id="reset-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@iiitbhopal.ac.in"
                  className="w-full rounded-lg border border-white/10 bg-[#0B0B0F] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#E50914]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[#E50914] py-2.5 text-sm font-bold text-white transition hover:bg-[#f6121d] disabled:opacity-60"
              >
                {loading ? "Sending..." : "Send Reset Link"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
