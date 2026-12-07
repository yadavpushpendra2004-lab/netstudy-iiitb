"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Flame,
  PlayCircle
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { VideoPlayer } from "@/components/VideoPlayer";
import {
  computeSubjectStats,
  formatDuration,
  type ProgressEntry,
  type SubjectDTO,
  type TopicDTO
} from "@/lib/format";

export default function SubjectStreamPage() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();

  const [subject, setSubject] = useState<SubjectDTO | null>(null);
  const [progress, setProgress] = useState<Record<string, ProgressEntry>>({});
  const [selectedUnitId, setSelectedUnitId] = useState<string>("");
  const [activeTopicId, setActiveTopicId] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetch("/api/auth/me"), fetch("/api/syllabus")])
      .then(async ([meRes, sylRes]) => {
        if (meRes.status === 401 || sylRes.status === 401) {
          router.push("/login");
          return;
        }
        const sylData = await sylRes.json();
        const subjects: SubjectDTO[] = sylData.subjects || [];
        const found = subjects.find((s) => s.id === params.id);
        if (!found) {
          router.push("/");
          return;
        }
        setSubject(found);
        setProgress(sylData.progress || {});

        const requestedTopic = searchParams.get("topic");
        if (requestedTopic) {
          for (const u of found.units) {
            if (u.topics.some((t) => t.id === requestedTopic)) {
              setSelectedUnitId(u.id);
              setActiveTopicId(requestedTopic);
              break;
            }
          }
        } else if (found.units[0]) {
          setSelectedUnitId(found.units[0].id);
          if (found.units[0].topics[0]) {
            setActiveTopicId(found.units[0].topics[0].id);
          }
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [params.id, router, searchParams]);

  const orderedTopics = useMemo(() => {
    if (!subject) return [];
    const list: { unitNumber: number; unitId: string; topic: TopicDTO }[] = [];
    for (const u of subject.units) {
      for (const t of u.topics) {
        list.push({ unitNumber: u.unitNumber, unitId: u.id, topic: t });
      }
    }
    return list;
  }, [subject]);

  const activeEntry = orderedTopics.find((item) => item.topic.id === activeTopicId);
  const activeIdx = orderedTopics.findIndex((item) => item.topic.id === activeTopicId);
  const nextEntry = activeIdx >= 0 && activeIdx + 1 < orderedTopics.length ? orderedTopics[activeIdx + 1] : null;

  async function handleProgressSync(
    topicId: string,
    lectureId: string,
    watchedSeconds: number,
    isCompleted?: boolean
  ) {
    setProgress((prev) => ({
      ...prev,
      [topicId]: {
        topicId,
        lectureId,
        watchedSeconds,
        isCompleted: isCompleted !== undefined ? isCompleted : prev[topicId]?.isCompleted ?? false,
        lastWatchedAt: new Date().toISOString()
      }
    }));

    await fetch("/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topicId, lectureId, watchedSeconds, isCompleted })
    });
  }

  if (loading || !subject) {
    return (
      <div className="min-h-screen bg-[#0B0B0F] text-zinc-400">
        <Navbar />
        <div className="mx-auto max-w-7xl px-6 py-16 text-center text-sm">
          Loading syllabus series...
        </div>
      </div>
    );
  }

  const stats = computeSubjectStats(subject, progress);
  const activeUnit = subject.units.find((u) => u.id === selectedUnitId) || subject.units[0];

  return (
    <div className="min-h-screen bg-[#0B0B0F] pb-16">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-zinc-300 transition hover:bg-white/10 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded bg-white/10 px-2 py-0.5 text-[11px] font-bold text-zinc-200">
                  {subject.code}
                </span>
                <span className="text-xs text-zinc-400">{subject.credits} Credits</span>
              </div>
              <h1 className="text-xl font-extrabold text-white sm:text-2xl">{subject.name}</h1>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-xl border border-white/10 bg-[#14141B] px-4 py-2.5 text-xs">
            <div>
              <span className="text-zinc-400">Completed</span>
              <p className="font-bold text-white">
                {stats.completedTopics}/{stats.totalTopics} Topics ({stats.progressPercent}%)
              </p>
            </div>
            <div className="h-7 w-px bg-white/10" />
            <div>
              <span className="text-zinc-400">Remaining</span>
              <p className="font-bold text-amber-400">{formatDuration(stats.remainingSeconds)}</p>
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Smooth Video Player + Reference Books */}
          <div className="space-y-6 lg:col-span-8">
            {activeEntry && (
              <VideoPlayer
                topic={activeEntry.topic}
                initialWatchedSeconds={progress[activeEntry.topic.id]?.watchedSeconds ?? 0}
                isCompleted={progress[activeEntry.topic.id]?.isCompleted ?? false}
                hasNextTopic={Boolean(nextEntry)}
                onProgressSync={handleProgressSync}
                onNextTopic={() => {
                  if (nextEntry) {
                    setSelectedUnitId(nextEntry.unitId);
                    setActiveTopicId(nextEntry.topic.id);
                  }
                }}
              />
            )}

            <div className="rounded-xl border border-white/10 bg-[#14141B] p-5">
              <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                <BookOpen className="h-4 w-4 text-[#E50914]" />
                Syllabus Reference Books
              </h3>
              <ul className="mt-3 space-y-1.5 text-xs text-zinc-400">
                {subject.referenceBooks.map((book) => (
                  <li key={book} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#E50914]" />
                    {book}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right: Seasons (Units) & Episodes (Topics) */}
          <div className="lg:col-span-4">
            <div className="rounded-xl border border-white/10 bg-[#14141B] p-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300">
                Syllabus Units (Seasons)
              </h3>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {subject.units.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => setSelectedUnitId(u.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      activeUnit?.id === u.id
                        ? "bg-[#E50914] text-white"
                        : "bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    Unit {u.unitNumber}
                  </button>
                ))}
              </div>

              {activeUnit && (
                <div className="mt-4">
                  <p className="text-xs font-semibold text-zinc-300">
                    Unit {activeUnit.unitNumber}: {activeUnit.title}
                  </p>

                  <div className="mt-3 space-y-2">
                    {activeUnit.topics.map((topic) => {
                      const isActive = topic.id === activeTopicId;
                      const done = progress[topic.id]?.isCompleted;

                      return (
                        <button
                          key={topic.id}
                          type="button"
                          onClick={() => setActiveTopicId(topic.id)}
                          className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${
                            isActive
                              ? "border-[#E50914] bg-[#E50914]/10"
                              : "border-white/5 bg-[#0B0B0F] hover:border-white/20"
                          }`}
                        >
                          <div className="mt-0.5">
                            {done ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                            ) : (
                              <PlayCircle
                                className={`h-4 w-4 ${
                                  isActive ? "text-[#E50914]" : "text-zinc-500"
                                }`}
                              />
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold text-zinc-500">
                                Ep {topic.orderIndex}
                              </span>
                              <div className="flex items-center gap-1.5">
                                {topic.title.includes("Solved Questions") && (
                                  <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-400">
                                    Solved Qs
                                  </span>
                                )}
                                {topic.isHighYield && !topic.title.includes("Solved Questions") && (
                                  <span className="flex items-center gap-0.5 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-400">
                                    <Flame className="h-3 w-3" /> Exam Key
                                  </span>
                                )}
                              </div>
                            </div>
                            <p className="mt-0.5 text-xs font-semibold text-white line-clamp-2">
                              {topic.title}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
