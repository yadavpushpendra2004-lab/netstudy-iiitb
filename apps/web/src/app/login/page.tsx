"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Play,
  Sparkles,
  ShieldCheck,
  Eye,
  EyeOff,
  Check,
  AlertCircle,
  UserPlus
} from "lucide-react";

const SAVED_EMAIL_KEY = "netstudy_saved_email";

function getPasswordStrength(pw: string) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Za-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;

  if (score <= 1) return { label: "Weak", color: "bg-red-500", width: "w-1/4" };
  if (score === 2) return { label: "Fair", color: "bg-amber-500", width: "w-2/4" };
  if (score === 3) return { label: "Good", color: "bg-blue-500", width: "w-3/4" };
  return { label: "Strong", color: "bg-emerald-500", width: "w-full" };
}

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState("");
  const [errorCode, setErrorCode] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(SAVED_EMAIL_KEY);
      if (saved) setEmail(saved);
    } catch {
      // ignore
    }
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setErrorCode("");

    const normalizedEmail = email.trim().toLowerCase();

    if (mode === "register") {
      if (password.length < 8) {
        setError("Password must be at least 8 characters long.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    }

    setLoading(true);

    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email: normalizedEmail, password, rememberMe }
          : { fullName: fullName.trim(), email: normalizedEmail, password, rememberMe };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Authentication failed");
        setErrorCode(data.code || "");
        setLoading(false);
        return;
      }

      try {
        if (rememberMe) {
          localStorage.setItem(SAVED_EMAIL_KEY, normalizedEmail);
        } else {
          localStorage.removeItem(SAVED_EMAIL_KEY);
        }
      } catch {
        // ignore
      }

      if (!data.user?.semesterId) {
        router.push("/onboarding");
      } else {
        router.push("/");
      }
      router.refresh();
    } catch {
      setError("Network error. Please check your connection and try again.");
      setLoading(false);
    }
  }

  async function loginDemoStudent() {
    setEmail("student@iiitbhopal.ac.in");
    setPassword("iiitbhopal123");
    setError("");
    setErrorCode("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email: "student@iiitbhopal.ac.in",
          password: "iiitbhopal123",
          rememberMe: true
        })
      });
      if (res.ok) {
        router.push("/");
        router.refresh();
      } else {
        setError("Demo account unavailable right now.");
        setLoading(false);
      }
    } catch {
      setError("Network error.");
      setLoading(false);
    }
  }

  const strength = getPasswordStrength(password);

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0B0B0F] px-4 py-10">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(229,9,20,0.22),_transparent_55%)]" />

      <div className="relative z-10 w-full max-w-md rounded-2xl border border-white/10 bg-[#14141B]/95 p-8 shadow-2xl backdrop-blur-xl">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#E50914] text-white shadow-lg shadow-[#E50914]/30">
            <Play className="h-5 w-5 fill-current" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white">
              NET<span className="text-[#E50914]">STUDY</span>
            </h1>
            <p className="text-xs text-zinc-400">Binge your syllabus. Ace your semester exams.</p>
          </div>
        </div>

        <div className="mb-6 grid grid-cols-2 rounded-lg bg-[#0B0B0F] p-1">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError("");
              setErrorCode("");
            }}
            className={`rounded-md py-2 text-sm font-semibold transition ${
              mode === "login" ? "bg-[#E50914] text-white" : "text-zinc-400 hover:text-white"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError("");
              setErrorCode("");
            }}
            className={`rounded-md py-2 text-sm font-semibold transition ${
              mode === "register" ? "bg-[#E50914] text-white" : "text-zinc-400 hover:text-white"
            }`}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              <div className="flex-1">
                <p>{error}</p>
                {errorCode === "USER_NOT_FOUND" && mode === "login" && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode("register");
                      setError("");
                      setErrorCode("");
                    }}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-white/20"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Create Account with this email
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} method="post" className="space-y-4">
          {mode === "register" && (
            <div>
              <label htmlFor="fullName" className="mb-1.5 block text-xs font-medium text-zinc-300">
                Full Name
              </label>
              <input
                id="fullName"
                name="name"
                type="text"
                required
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Aarav Sharma"
                className="w-full rounded-lg border border-white/10 bg-[#0B0B0F] px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-[#E50914]"
              />
            </div>
          )}

          <div>
            <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-zinc-300">
              Email Address
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="username email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@iiitbhopal.ac.in"
              className="w-full rounded-lg border border-white/10 bg-[#0B0B0F] px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-[#E50914]"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="password" className="text-xs font-medium text-zinc-300">
                Password
              </label>
              {mode === "login" && (
                <Link
                  href="/forgot-password"
                  className="text-[11px] font-semibold text-[#E50914] hover:underline"
                >
                  Forgot password?
                </Link>
              )}
            </div>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                required
                minLength={mode === "register" ? 8 : 6}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-white/10 bg-[#0B0B0F] px-3.5 py-2.5 pr-10 text-sm text-white outline-none transition focus:border-[#E50914]"
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            {mode === "register" && password.length > 0 && (
              <div className="mt-2 space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-zinc-400">Password strength</span>
                  <span className="font-semibold text-zinc-200">{strength.label}</span>
                </div>
                <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
                  <div className={`h-full transition-all ${strength.color} ${strength.width}`} />
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-zinc-400">
                  <span className={password.length >= 8 ? "text-emerald-400" : ""}>
                    • 8+ chars
                  </span>
                  <span className={/[A-Za-z]/.test(password) ? "text-emerald-400" : ""}>
                    • Letter
                  </span>
                  <span className={/\d/.test(password) ? "text-emerald-400" : ""}>
                    • Number
                  </span>
                </div>
              </div>
            )}
          </div>

          {mode === "register" && (
            <div>
              <label
                htmlFor="confirmPassword"
                className="mb-1.5 block text-xs font-medium text-zinc-300"
              >
                Confirm Password
              </label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-white/10 bg-[#0B0B0F] px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-[#E50914]"
              />
            </div>
          )}

          <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-300 select-none">
            <span
              className={`flex h-4 w-4 items-center justify-center rounded border transition ${
                rememberMe
                  ? "border-[#E50914] bg-[#E50914] text-white"
                  : "border-white/20 bg-[#0B0B0F]"
              }`}
            >
              {rememberMe && <Check className="h-3 w-3" />}
            </span>
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="sr-only"
            />
            Keep me signed in for 30 days & remember email
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#E50914] py-2.5 text-sm font-bold text-white shadow-lg shadow-[#E50914]/25 transition hover:bg-[#f6121d] disabled:opacity-60"
          >
            {loading
              ? "Please wait..."
              : mode === "login"
                ? "Sign In & Stream Lectures"
                : "Create Student Account"}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-white/10" />
          <span className="text-[11px] uppercase tracking-wider text-zinc-500">Quick Demo</span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        <button
          type="button"
          onClick={loginDemoStudent}
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 py-2.5 text-xs font-semibold text-zinc-200 transition hover:bg-white/10"
        >
          <Sparkles className="h-4 w-4 text-amber-400" />
          Sign in as IIIT Bhopal Demo Student (CSE Sem 4)
        </button>

        <p className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
          Encrypted HTTP-only session • Syncs across Web & Mobile
        </p>
      </div>
    </div>
  );
}
