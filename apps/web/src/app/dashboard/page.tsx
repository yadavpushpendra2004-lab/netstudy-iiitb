"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Clock, Flame, Play, Trophy } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import {
  computeSubjectStats,
  formatDuration,
  type ProgressEntry,
  type SubjectDTO
} from "@/lib/format";

export default function DashboardPage() {
  const router = useRouter();
  const [subjects, setSubjects] = useState<SubjectDTO[]>([]);
  const [progress, setProgress] = useState<Record<string, ProgressEntry>>({});
  const [examModeOnly, setExamModeOnly] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetch("/api/auth/me"), fetch("/api/syllabus")])
      .then(async ([meRes, sylRes]) => {
        if (meRes.status === 401) {
          router.push("/login");
          return;
        }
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
          Calculating your exam readiness...
        </div>
      </div>
    );
  }

  let totalTopics = 0;
  let completedTopics = 0;
  let totalSeconds = 0;
  let remainingSeconds = 0;

  const highYieldQueue: {
    subjectId: string;
    subjectCode: string;
    topicId: string;
    topicTitle: string;
    unitNumber: number;
    durationSeconds: number;
    isHighYield: boolean;
  }[] = [];

  for (const subj of subjects) {
    const s = computeSubjectStats(subj, progress);
    totalTopics += s.totalTopics;
    completedTopics += s.completedTopics;
    totalSeconds += s.totalSeconds;
    remainingSeconds += s.remainingSeconds;

    for (const u of subj.units) {
      for (const t of u.topics) {
        const done = progress[t.id]?.isCompleted;
        if (!done && (!examModeOnly || t.isHighYield)) {
          highYieldQueue.push({
            subjectId: subj.id,
            subjectCode: subj.code,
            topicId: t.id,
            topicTitle: t.title,
            unitNumber: u.unitNumber,
            durationSeconds: t.lectures[0]?.durationSeconds ?? 600,
            isHighYield: t.isHighYield
          });
        }
      }
    }
  }

  const overallPercent = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  return (
    <div className="min-h-screen bg-[#0B0B0F] pb-16">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
        <div className="mb-8">
          <h1 className="text-2xl font-black text-white sm:text-3xl">
            Progressive Exam Dashboard
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Track completed topics, remaining lecture hours, and jump straight into unfinished exam topics.
          </p>
        </div>

        {/* Summary KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-[#14141B] p-5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Syllabus Mastery</span>
              <Trophy className="h-4 w-4 text-amber-400" />
            </div>
            <p className="mt-2 text-3xl font-black text-white">{overallPercent}%</p>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-[#E50914]"
                style={{ width: `${overallPercent}%` }}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#14141B] p-5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Topics Finished</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="mt-2 text-3xl font-black text-white">
              {completedTopics} <span className="text-lg font-medium text-zinc-500">/ {totalTopics}</span>
            </p>
            <p className="mt-1 text-xs text-zinc-400">
              {totalTopics - completedTopics} topics left to watch
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#14141B] p-5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Hours Remaining</span>
              <Clock className="h-4 w-4 text-[#E50914]" />
            </div>
            <p className="mt-2 text-3xl font-black text-amber-400">
              {formatDuration(remainingSeconds)}
            </p>
            <p className="mt-1 text-xs text-zinc-400">
              Out of {formatDuration(totalSeconds)} total course length
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#14141B] p-5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>2x Speed Estimate</span>
              <Flame className="h-4 w-4 text-orange-400" />
            </div>
            <p className="mt-2 text-3xl font-black text-white">
              {formatDuration(Math.ceil(remainingSeconds / 2))}
            </p>
            <p className="mt-1 text-xs text-zinc-400">Last-minute cramming time at 2x speed</p>
          </div>
        </div>

        {/* Subject Breakdown + Last-Minute Exam Queue */}
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <h2 className="text-lg font-bold text-white">Subject-Wise Progress</h2>
            {subjects.map((subj) => {
              const stats = computeSubjectStats(subj, progress);
              return (
                <div
                  key={subj.id}
                  className="rounded-xl border border-white/10 bg-[#14141B] p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold text-zinc-400">{subj.code}</span>
                      <h3 className="text-base font-bold text-white">{subj.name}</h3>
                    </div>
                    <Link
                      href={`/subjects/${subj.id}`}
                      className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#E50914]"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      Continue
                    </Link>
                  </div>

                  <div className="mt-4 flex items-center justify-between text-xs text-zinc-400">
                    <span>
                      {stats.completedTopics}/{stats.totalTopics} topics ({stats.progressPercent}%)
                    </span>
                    <span className="text-amber-400">
                      {formatDuration(stats.remainingSeconds)} left
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${stats.progressPercent}%`,
                        backgroundColor: subj.accentColor || "#E50914"
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-xl border border-white/10 bg-[#14141B] p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                  <Flame className="h-5 w-5 text-[#E50914]" />
                  Last-Minute Exam Queue
                </h2>
                <button
                  type="button"
                  onClick={() => setExamModeOnly(!examModeOnly)}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                    examModeOnly
                      ? "bg-amber-500/20 text-amber-400 border border-amber-500/40"
                      : "bg-white/10 text-zinc-300"
                  }`}
                >
                  {examModeOnly ? "High-Yield Only" : "All Remaining"}
                </button>
              </div>
              <p className="mt-1 text-xs text-zinc-400">
                Click any unfinished topic to stream it immediately.
              </p>

              <div className="mt-4 space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
                {highYieldQueue.length === 0 ? (
                  <p className="py-8 text-center text-xs text-emerald-400">
                    All topics in this filter are completed!
                  </p>
                ) : (
                  highYieldQueue.map((item) => (
                    <Link
                      key={item.topicId}
                      href={`/subjects/${item.subjectId}?topic=${item.topicId}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-[#0B0B0F] p-3 transition hover:border-[#E50914]"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                          <span className="font-bold text-zinc-200">{item.subjectCode}</span>
                          <span>• Unit {item.unitNumber}</span>
                          {item.isHighYield && (
                            <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-400">
                              Exam Key
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-xs font-semibold text-white">
                          {item.topicTitle}
                        </p>
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
