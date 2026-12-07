"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Play, BarChart3, GraduationCap, LogOut, MessageSquarePlus, Shield } from "lucide-react";
import { FeedbackModal } from "@/components/FeedbackModal";

interface NavbarProps {
  userName?: string;
  subtitle?: string;
}

export function Navbar({ userName, subtitle }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user?.isAdmin) setIsAdmin(true);
      })
      .catch(() => {});
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0B0B0F]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded bg-[#E50914] text-white shadow-lg shadow-[#E50914]/30">
              <Play className="h-4 w-4 fill-current" />
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-white">
                NET<span className="text-[#E50914]">STUDY</span>
              </span>
              {subtitle && (
                <p className="hidden text-[11px] text-zinc-400 sm:block">{subtitle}</p>
              )}
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            <Link
              href="/"
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                pathname === "/"
                  ? "bg-white/10 text-white"
                  : "text-zinc-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              Browse Syllabus
            </Link>
            <Link
              href="/dashboard"
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition ${
                pathname === "/dashboard"
                  ? "bg-white/10 text-white"
                  : "text-zinc-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <BarChart3 className="h-4 w-4" />
              Progress Dashboard
            </Link>
            <Link
              href="/onboarding"
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition ${
                pathname === "/onboarding"
                  ? "bg-white/10 text-white"
                  : "text-zinc-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <GraduationCap className="h-4 w-4" />
              Change Sem/Branch
            </Link>
            {isAdmin && (
              <Link
                href="/admin"
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-bold transition ${
                  pathname === "/admin"
                    ? "bg-[#E50914] text-white"
                    : "border border-[#E50914]/40 bg-[#E50914]/15 text-[#E50914] hover:bg-[#E50914]/25"
                }`}
              >
                <Shield className="h-4 w-4" />
                Creator Admin
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {userName && (
            <span className="hidden text-xs text-zinc-400 sm:inline">
              Hi, <strong className="text-zinc-200">{userName}</strong>
            </span>
          )}
          <Link
            href="/dashboard"
            className="rounded-md bg-white/10 px-2.5 py-1.5 text-xs font-medium text-white md:hidden"
          >
            Dashboard
          </Link>
          <button
            type="button"
            onClick={() => setFeedbackOpen(true)}
            className="flex items-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-[#E50914]/50 hover:bg-[#E50914]/15 hover:text-white"
          >
            <MessageSquarePlus className="h-3.5 w-3.5 text-[#E50914]" />
            <span className="hidden sm:inline">Feedback</span>
          </button>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>
      <FeedbackModal isOpen={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
    </header>
  );
}
