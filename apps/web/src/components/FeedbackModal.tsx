"use client";

import { useState } from "react";
import { X, Star, Send, FileSpreadsheet, CheckCircle2 } from "lucide-react";

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  subjectCode?: string;
  subjectName?: string;
  topicTitle?: string;
}

const CATEGORIES = [
  "Wrong Video",
  "Missing Topic",
  "UI / Bug",
  "General Feedback"
];

export function FeedbackModal({
  isOpen,
  onClose,
  subjectCode,
  subjectName,
  topicTitle
}: FeedbackModalProps) {
  const [category, setCategory] = useState(
    topicTitle ? "Wrong Video" : "General Feedback"
  );
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          rating,
          comment,
          subjectCode,
          subjectName,
          topicTitle,
          pageUrl: typeof window !== "undefined" ? window.location.pathname : ""
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit feedback.");
        setSubmitting(false);
        return;
      }
      setSubmitted(true);
      setComment("");
      setSubmitting(false);
    } catch {
      setError("Network error. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 backdrop-blur-sm">
      <div className="relative w-full max-w-lg rounded-2xl border border-white/15 bg-[#14141B] p-6 shadow-2xl">
        <button
          type="button"
          onClick={() => {
            setSubmitted(false);
            onClose();
          }}
          aria-label="Close feedback modal"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <h2 className="text-lg font-extrabold text-white">Send Feedback</h2>
        <p className="mt-1 text-xs text-zinc-400">
          Help improve NetStudy for IIIT Bhopal students. All feedback is exportable to Excel.
        </p>

        {(subjectName || topicTitle) && (
          <div className="mt-3 rounded-lg border border-white/10 bg-[#0B0B0F] px-3 py-2 text-xs text-zinc-300">
            {subjectName && (
              <p className="font-semibold text-white">
                {subjectCode ? `${subjectCode} — ` : ""}
                {subjectName}
              </p>
            )}
            {topicTitle && <p className="mt-0.5 text-zinc-400">Episode: {topicTitle}</p>}
          </div>
        )}

        {submitted ? (
          <div className="my-6 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
            <h3 className="mt-3 text-base font-bold text-white">Feedback Saved!</h3>
            <p className="mt-1 text-xs text-zinc-400">
              Thank you! Your comment has been recorded and added to the Excel sheet.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <a
                href="/api/feedback/export"
                download="netstudy-feedback.xlsx"
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25"
              >
                <FileSpreadsheet className="h-4 w-4" />
                Download Excel (.xlsx)
              </a>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  onClose();
                }}
                className="rounded-lg bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-300">Category</label>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                      category === cat
                        ? "border-[#E50914] bg-[#E50914]/20 text-white"
                        : "border-white/10 bg-[#0B0B0F] text-zinc-400 hover:text-white"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-300">Rating</label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-0.5 transition hover:scale-110"
                  >
                    <Star
                      className={`h-5 w-5 ${
                        star <= rating
                          ? "fill-amber-400 text-amber-400"
                          : "text-zinc-600"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="fb-comment" className="mb-1.5 block text-xs font-semibold text-zinc-300">
                Your Comment
              </label>
              <textarea
                id="fb-comment"
                required
                rows={4}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Write your feedback, report an unrelated video, or suggest a topic..."
                className="w-full rounded-lg border border-white/10 bg-[#0B0B0F] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#E50914]"
              />
            </div>

            {error && (
              <p className="text-xs text-red-400">{error}</p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <a
                href="/api/feedback/export"
                download="netstudy-feedback.xlsx"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:underline"
              >
                <FileSpreadsheet className="h-4 w-4" />
                Export All to Excel (.xlsx)
              </a>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#E50914] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#f6121d] disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                {submitting ? "Saving..." : "Submit Feedback"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
