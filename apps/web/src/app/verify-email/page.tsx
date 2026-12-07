"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, AlertCircle } from "lucide-react";

function VerifyEmailInner() {
  const params = useSearchParams();
  const token = params.get("token") || "";
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Missing verification token.");
      return;
    }

    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token })
    })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) {
          setStatus("error");
          setMessage(d.error || "Verification failed.");
        } else {
          setStatus("ok");
        }
      })
      .catch(() => {
        setStatus("error");
        setMessage("Network error.");
      });
  }, [token]);

  if (status === "loading") {
    return <p className="text-center text-sm text-zinc-300">Verifying your email...</p>;
  }

  if (status === "error") {
    return (
      <div className="text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-red-400" />
        <h1 className="mt-3 text-lg font-bold text-white">Verification Failed</h1>
        <p className="mt-1 text-xs text-zinc-400">{message}</p>
        <Link
          href="/login"
          className="mt-5 inline-block rounded-lg bg-white/10 px-4 py-2 text-xs font-bold text-white"
        >
          Back to Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="text-center">
      <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
      <h1 className="mt-3 text-lg font-bold text-white">Email Verified!</h1>
      <p className="mt-1 text-xs text-zinc-400">Your NetStudy student account is now active.</p>
      <Link
        href="/login"
        className="mt-5 inline-block rounded-lg bg-[#E50914] px-5 py-2.5 text-xs font-bold text-white"
      >
        Sign In Now
      </Link>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0B0B0F] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#14141B] p-8 shadow-2xl">
        <Suspense fallback={<p className="text-xs text-zinc-400">Loading...</p>}>
          <VerifyEmailInner />
        </Suspense>
      </div>
    </div>
  );
}
