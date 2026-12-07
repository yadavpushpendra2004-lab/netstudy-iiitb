"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Shield,
  FileSpreadsheet,
  Users,
  BookOpen,
  MessageSquare,
  Trash2,
  Search,
  Video,
  CheckCircle2,
  ArrowLeft,
  Star
} from "lucide-react";

interface AdminStats {
  totalUsers: number;
  totalSubjects: number;
  totalTopics: number;
  totalLectures: number;
  totalFeedback: number;
  completedTopicsCount: number;
}

interface FeedbackRow {
  id: string;
  userName: string;
  userEmail: string;
  subjectCode: string | null;
  subjectName: string | null;
  topicTitle: string | null;
  category: string;
  rating: number;
  comment: string;
  createdAt: string;
}

interface StudentRow {
  id: string;
  fullName: string;
  email: string;
  createdAt: string;
  branch?: { code: string } | null;
  semester?: { number: number } | null;
  _count: { progress: number };
}

interface TopicSearchRow {
  id: string;
  title: string;
  unit: {
    unitNumber: number;
    subject: { code: string; name: string };
  };
  lectures: {
    id: string;
    title: string;
    videoId: string;
    channelName: string;
  }[];
}

export default function AdminDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [tab, setTab] = useState<"feedback" | "videos" | "students">("feedback");
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [feedbacks, setFeedbacks] = useState<FeedbackRow[]>([]);
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [categoryFilter, setCategoryFilter] = useState("All");

  // Video editor state
  const [searchQ, setSearchQ] = useState("");
  const [searchResults, setSearchResults] = useState<TopicSearchRow[]>([]);
  const [editingTopic, setEditingTopic] = useState<TopicSearchRow | null>(null);
  const [newVideoUrl, setNewVideoUrl] = useState("");
  const [newChannel, setNewChannel] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [saveMsg, setSaveMsg] = useState("");

  async function loadAdminData() {
    setLoading(true);
    const res = await fetch("/api/admin/overview");
    if (res.status === 401 || res.status === 403) {
      setForbidden(true);
      setLoading(false);
      return;
    }
    const data = await res.json();
    setStats(data.stats);
    setFeedbacks(data.feedbacks || []);
    setStudents(data.users || []);
    setForbidden(false);
    setLoading(false);
  }

  useEffect(() => {
    loadAdminData();
  }, []);

  async function handleDeleteFeedback(id: string) {
    const res = await fetch(`/api/admin/feedback?id=${encodeURIComponent(id)}`, {
      method: "DELETE"
    });
    if (res.ok) {
      setFeedbacks((prev) => prev.filter((f) => f.id !== id));
    }
  }

  async function handleSearchTopics(e: React.FormEvent) {
    e.preventDefault();
    setSaveMsg("");
    const res = await fetch(`/api/admin/lectures?q=${encodeURIComponent(searchQ)}`);
    if (res.ok) {
      const data = await res.json();
      setSearchResults(data.topics || []);
    }
  }

  async function handleSaveVideo(e: React.FormEvent) {
    e.preventDefault();
    if (!editingTopic) return;
    setSaveMsg("");
    const res = await fetch("/api/admin/lectures", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        topicId: editingTopic.id,
        videoUrl: newVideoUrl,
        channelName: newChannel || "Curated Lecture",
        title: newTitle || editingTopic.title,
        replaceExisting: true
      })
    });
    const data = await res.json();
    if (res.ok) {
      setSaveMsg(`Updated "${editingTopic.title}" with video ${data.lecture.videoId}!`);
      setEditingTopic(null);
      setNewVideoUrl("");
      setNewChannel("");
      setNewTitle("");
    } else {
      setSaveMsg(data.error || "Failed to update video.");
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#09090D] text-sm text-zinc-400">
        Verifying Creator Admin session...
      </div>
    );
  }

  if (forbidden) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#09090D] px-4">
        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#14141B] p-8 text-center shadow-2xl">
          <Shield className="mx-auto h-12 w-12 text-[#E50914]" />
          <h1 className="mt-4 text-xl font-extrabold text-white">Creator Admin Only</h1>
          <p className="mt-2 text-xs leading-relaxed text-zinc-400">
            This dashboard is restricted to the creator account (
            <strong className="text-zinc-200">yadavpushpendra2004@gmail.com</strong>). Please sign in
            with your creator email to manage feedback, Excel exports, and lectures.
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <Link
              href="/login"
              className="rounded-lg bg-[#E50914] py-2.5 text-xs font-bold text-white hover:bg-[#f6121d]"
            >
              Sign In as Creator
            </Link>
            <Link
              href="/"
              className="rounded-lg border border-white/15 bg-white/5 py-2.5 text-xs font-semibold text-zinc-300 hover:bg-white/10"
            >
              Back to Student App
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const filteredFeedback =
    categoryFilter === "All"
      ? feedbacks
      : feedbacks.filter((f) => f.category === categoryFilter);

  return (
    <div className="min-h-screen bg-[#09090D] text-zinc-100 pb-16">
      {/* Dedicated Creator Admin Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#111118]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E50914] text-white">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-white">
                NET<span className="text-[#E50914]">STUDY</span> • Creator Admin Console
              </h1>
              <p className="text-[11px] text-zinc-400">
                Manage student feedback, export Excel reports & fix lecture videos live
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="/api/feedback/export"
              download="netstudy-feedback.xlsx"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-500"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Download Feedback Excel (.xlsx)
            </a>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-zinc-300 hover:bg-white/10 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Student UI
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
        {/* KPI Cards */}
        {stats && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-white/10 bg-[#14141B] p-5">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>Registered Students</span>
                <Users className="h-4 w-4 text-blue-400" />
              </div>
              <p className="mt-2 text-3xl font-black text-white">{stats.totalUsers}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#14141B] p-5">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>Subjects & Episodes</span>
                <BookOpen className="h-4 w-4 text-amber-400" />
              </div>
              <p className="mt-2 text-3xl font-black text-white">
                {stats.totalSubjects}{" "}
                <span className="text-sm font-medium text-zinc-400">
                  / {stats.totalTopics} eps
                </span>
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#14141B] p-5">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>Student Feedback</span>
                <MessageSquare className="h-4 w-4 text-[#E50914]" />
              </div>
              <p className="mt-2 text-3xl font-black text-white">{stats.totalFeedback}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#14141B] p-5">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>Topics Completed</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              </div>
              <p className="mt-2 text-3xl font-black text-white">{stats.completedTopicsCount}</p>
            </div>
          </div>
        )}

        {/* Admin Tabs */}
        <div className="mt-8 flex flex-wrap gap-2 border-b border-white/10 pb-3">
          <button
            type="button"
            onClick={() => setTab("feedback")}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
              tab === "feedback"
                ? "bg-[#E50914] text-white"
                : "bg-white/5 text-zinc-400 hover:text-white"
            }`}
          >
            Feedback Inbox ({feedbacks.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("videos")}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
              tab === "videos"
                ? "bg-[#E50914] text-white"
                : "bg-white/5 text-zinc-400 hover:text-white"
            }`}
          >
            Fix / Update Lecture Videos
          </button>
          <button
            type="button"
            onClick={() => setTab("students")}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
              tab === "students"
                ? "bg-[#E50914] text-white"
                : "bg-white/5 text-zinc-400 hover:text-white"
            }`}
          >
            Registered Students ({students.length})
          </button>
        </div>

        {/* Tab 1: Feedback */}
        {tab === "feedback" && (
          <section className="mt-6">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              {["All", "Wrong Video", "Missing Topic", "UI / Bug", "General Feedback"].map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      categoryFilter === cat
                        ? "bg-white text-black"
                        : "bg-white/5 text-zinc-400 hover:text-white"
                    }`}
                  >
                    {cat}
                  </button>
                )
              )}
            </div>

            {filteredFeedback.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-[#14141B] p-10 text-center text-xs text-zinc-400">
                No feedback comments in this category yet.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredFeedback.map((fb) => (
                  <div
                    key={fb.id}
                    className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-white/10 bg-[#14141B] p-4"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="rounded bg-[#E50914]/20 px-2 py-0.5 text-[11px] font-bold text-[#E50914]">
                          {fb.category}
                        </span>
                        <span className="font-bold text-white">{fb.userName}</span>
                        {fb.userEmail && (
                          <span className="text-zinc-400">({fb.userEmail})</span>
                        )}
                        <span className="inline-flex items-center gap-0.5 text-amber-400">
                          <Star className="h-3.5 w-3.5 fill-current" />
                          {fb.rating}/5
                        </span>
                      </div>
                      {(fb.subjectName || fb.topicTitle) && (
                        <p className="mt-1.5 text-xs text-zinc-400">
                          {fb.subjectCode ? `${fb.subjectCode} • ` : ""}
                          {fb.subjectName}
                          {fb.topicTitle ? ` → ${fb.topicTitle}` : ""}
                        </p>
                      )}
                      <p className="mt-2 text-sm text-zinc-100">{fb.comment}</p>
                      <p className="mt-2 text-[11px] text-zinc-500">
                        {new Date(fb.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteFeedback(fb.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-zinc-400 hover:border-red-500/40 hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Resolve
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Tab 2: Live Video Editor */}
        {tab === "videos" && (
          <section className="mt-6 space-y-5">
            <form onSubmit={handleSearchTopics} className="flex gap-2">
              <input
                type="text"
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="Search any topic or subject (e.g. Indexing, Normalization, Semaphores)..."
                className="flex-1 rounded-lg border border-white/10 bg-[#14141B] px-4 py-2.5 text-sm text-white outline-none focus:border-[#E50914]"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#E50914] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#f6121d]"
              >
                <Search className="h-4 w-4" />
                Search
              </button>
            </form>

            {saveMsg && (
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
                {saveMsg}
              </div>
            )}

            {editingTopic && (
              <form
                onSubmit={handleSaveVideo}
                className="rounded-xl border border-[#E50914]/50 bg-[#14141B] p-5 space-y-3"
              >
                <h3 className="text-sm font-bold text-white">
                  Replace Primary Lecture for: {editingTopic.title}
                </h3>
                <div className="grid gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    required
                    value={newVideoUrl}
                    onChange={(e) => setNewVideoUrl(e.target.value)}
                    placeholder="YouTube URL or 11-char ID"
                    className="rounded-lg border border-white/10 bg-[#0B0B0F] px-3 py-2 text-xs text-white outline-none focus:border-[#E50914]"
                  />
                  <input
                    type="text"
                    value={newChannel}
                    onChange={(e) => setNewChannel(e.target.value)}
                    placeholder="Channel (e.g. Gate Smashers)"
                    className="rounded-lg border border-white/10 bg-[#0B0B0F] px-3 py-2 text-xs text-white outline-none focus:border-[#E50914]"
                  />
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Lecture Title"
                    className="rounded-lg border border-white/10 bg-[#0B0B0F] px-3 py-2 text-xs text-white outline-none focus:border-[#E50914]"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="rounded-lg bg-[#E50914] px-4 py-2 text-xs font-bold text-white"
                  >
                    Save Video Live
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingTopic(null)}
                    className="rounded-lg bg-white/10 px-4 py-2 text-xs text-zinc-300"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-2.5">
              {searchResults.map((t) => (
                <div
                  key={t.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#14141B] p-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold text-zinc-400">
                      {t.unit.subject.code} • {t.unit.subject.name} (Unit {t.unit.unitNumber})
                    </p>
                    <p className="text-sm font-bold text-white">{t.title}</p>
                    {t.lectures[0] && (
                      <p className="mt-1 text-xs text-zinc-400">
                        Current: <span className="text-zinc-200">{t.lectures[0].title}</span> (
                        {t.lectures[0].channelName} • {t.lectures[0].videoId})
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTopic(t);
                      setNewTitle(t.title);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#E50914]"
                  >
                    <Video className="h-3.5 w-3.5" />
                    Replace Video
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Tab 3: Registered Students */}
        {tab === "students" && (
          <section className="mt-6 overflow-x-auto rounded-xl border border-white/10 bg-[#14141B]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 bg-white/5 text-zinc-400">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Branch / Sem</th>
                  <th className="px-4 py-3">Topics Watched</th>
                  <th className="px-4 py-3">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {students.map((st) => (
                  <tr key={st.id} className="hover:bg-white/5">
                    <td className="px-4 py-3 font-semibold text-white">{st.fullName}</td>
                    <td className="px-4 py-3 text-zinc-300">{st.email}</td>
                    <td className="px-4 py-3 text-zinc-400">
                      {st.branch?.code || "-"} {st.semester ? `Sem ${st.semester.number}` : ""}
                    </td>
                    <td className="px-4 py-3 text-emerald-400 font-semibold">
                      {st._count.progress}
                    </td>
                    <td className="px-4 py-3 text-zinc-500">
                      {new Date(st.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
      </main>
    </div>
  );
}
