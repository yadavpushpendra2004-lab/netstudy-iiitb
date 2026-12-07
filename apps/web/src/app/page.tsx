"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Play, Clock, CheckCircle2, BookOpen, BarChart3, Flame } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import {
  computeSubjectStats,
  formatDuration,
  type ProgressEntry,
  type SubjectDTO
} from "@/lib/format";

interface UserInfo {
  fullName: string;
  institute?: { shortCode: string } | null;
  branch?: { code: string } | null;
  semester?: { number: number } | null;
}

export default function HomePage() {
  const router = useRouter();
  const [user, setUser] = useState<UserInfo | null>(null);
  const [subjects, setSubjects] = useState<SubjectDTO[]>([]);
  const [progress, setProgress] = useState<Record<string, ProgressEntry>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetch("/api/auth/me"), fetch("/api/syllabus")])
      .then(async ([meRes, sylRes]) => {
        if (meRes.status === 401) {
          router.push("/login");
          return;
        }
        const meData = await meRes.json();
        if (!meData.user?.semesterId) {
          router.push("/onboarding");
          return;
        }
        setUser(meData.user);

        const sylData = await sylRes.json();
        setSubjects(sylData.subjects || []);
        setProgress(sylData.progress || {});
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B0B0F] text-zinc-400">
        <Navbar />
        <div className="mx-auto max-w-7xl px-6 py-20 text-center text-sm">
          Loading your personalized syllabus...
        </div>
      </div>
    );
  }

  const featured = subjects[0];
  const featuredStats = featured ? computeSubjectStats(featured, progress) : null;
  const academicSubtitle = user
    ? `${user.institute?.shortCode || "IIIT-BHOPAL"} • ${user.branch?.code || "CSE"} • Sem ${
        user.semester?.number || 4
      }`
    : undefined;

  return (
    <div className="min-h-screen bg-[#0B0B0F] pb-16">
      <Navbar userName={user?.fullName} subtitle={academicSubtitle} />

      {/* Netflix-style Featured Subject Hero */}
      {featured && featuredStats && (
        <section className="relative overflow-hidden border-b border-white/10 bg-gradient-to-br from-[#1A0B0E] via-[#12121A] to-[#0B0B0F]">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2">
                <span className="rounded bg-[#E50914] px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-white">
                  Featured Series
                </span>
                <span className="text-xs font-semibold text-zinc-300">
                  {featured.code} • {featured.units.length} Units (Seasons)
                </span>
              </div>

              <h1 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-5xl">
                {featured.name}
              </h1>

              <p className="mt-3 text-sm leading-relaxed text-zinc-300 sm:text-base">
                {featured.description}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-4 text-xs text-zinc-300">
                <span className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-amber-400" />
                  {formatDuration(featuredStats.remainingSeconds)} remaining
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  {featuredStats.completedTopics}/{featuredStats.totalTopics} topics done
                </span>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  href={`/subjects/${featured.id}`}
                  className="flex items-center gap-2 rounded-lg bg-[#E50914] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-[#E50914]/30 transition hover:bg-[#f6121d]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  {featuredStats.completedTopics > 0 ? "Resume Series" : "Start Watching"}
                </Link>
                <Link
                  href="/dashboard"
                  className="flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  <BarChart3 className="h-4 w-4" />
                  Exam Progress Dashboard
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Subject Series Grid */}
      <main className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">Your Semester Syllabus Series</h2>
            <p className="text-xs text-zinc-400">
              Every unit and topic arranged in exact {user?.institute?.shortCode || "IIIT Bhopal"} order
            </p>
          </div>
          <Link
            href="/onboarding"
            className="text-xs font-semibold text-[#E50914] hover:underline"
          >
            Switch Semester / Branch
          </Link>
        </div>

        {subjects.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#14141B] p-10 text-center">
            <p className="text-sm text-zinc-300">
              No subjects seeded for this semester yet. Switch to <strong>CSE Semester 4</strong> to
              explore the full IIIT Bhopal demo catalog!
            </p>
            <Link
              href="/onboarding"
              className="mt-4 inline-block rounded-lg bg-[#E50914] px-5 py-2.5 text-xs font-bold text-white"
            >
              Select CSE Semester 4
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {subjects.map((subject) => {
              const stats = computeSubjectStats(subject, progress);
              const totalTopics = stats.totalTopics;

              return (
                <Link
                  key={subject.id}
                  href={`/subjects/${subject.id}`}
                  className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#14141B] transition hover:-translate-y-1 hover:border-white/25 hover:shadow-2xl"
                >
                  <div>
                    <div
                      className="flex h-32 flex-col justify-between p-5"
                      style={{
                        background: `linear-gradient(135deg, ${subject.accentColor}40 0%, #14141B 95%)`
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="rounded bg-black/50 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur">
                          {subject.code}
                        </span>
                        <span className="rounded-full bg-black/50 px-2.5 py-1 text-[11px] font-semibold text-zinc-200">
                          {subject.units.length} Units • {totalTopics} Episodes
                        </span>
                      </div>

                      <h3 className="text-lg font-extrabold text-white group-hover:text-[#E50914] transition">
                        {subject.name}
                      </h3>
                    </div>

                    <div className="p-5">
                      <p className="text-xs leading-relaxed text-zinc-400 line-clamp-2">
                        {subject.description}
                      </p>

                      {subject.referenceBooks[0] && (
                        <p className="mt-3 flex items-center gap-1.5 text-[11px] text-zinc-500 truncate">
                          <BookOpen className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                          {subject.referenceBooks[0]}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="border-t border-white/5 px-5 py-4">
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="font-semibold text-zinc-200">
                        {stats.progressPercent}% Complete
                      </span>
                      <span className="flex items-center gap-1 text-amber-400">
                        <Flame className="h-3.5 w-3.5" />
                        {formatDuration(stats.remainingSeconds)} left
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-[#E50914] transition-all"
                        style={{ width: `${stats.progressPercent}%` }}
                      />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
