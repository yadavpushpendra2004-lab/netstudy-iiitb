"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  SkipForward,
  AlertTriangle,
  ExternalLink,
  Tv,
  MessageSquareWarning
} from "lucide-react";
import type { LectureDTO, TopicDTO } from "@/lib/format";
import { FeedbackModal } from "@/components/FeedbackModal";

interface VideoPlayerProps {
  topic: TopicDTO;
  initialWatchedSeconds?: number;
  isCompleted?: boolean;
  hasNextTopic: boolean;
  onProgressSync: (
    topicId: string,
    lectureId: string,
    watchedSeconds: number,
    isCompleted?: boolean
  ) => void;
  onNextTopic: () => void;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        el: HTMLElement | string,
        opts: {
          videoId: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (e: { target: YTPlayer }) => void;
            onStateChange?: (e: { data: number; target: YTPlayer }) => void;
            onError?: () => void;
          };
        }
      ) => YTPlayer;
      PlayerState?: { ENDED: number; PLAYING: number; PAUSED: number };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YTPlayer {
  getCurrentTime: () => number;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  destroy: () => void;
}

export function VideoPlayer({
  topic,
  initialWatchedSeconds = 0,
  isCompleted = false,
  hasNextTopic,
  onProgressSync,
  onNextTopic
}: VideoPlayerProps) {
  const [lectureIdx, setLectureIdx] = useState(0);
  const [playerError, setPlayerError] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const heartbeatRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const lectures: LectureDTO[] = topic.lectures;
  const activeLecture = lectures[lectureIdx] || lectures[0];

  useEffect(() => {
    setLectureIdx(0);
    setPlayerError(false);
  }, [topic.id]);

  useEffect(() => {
    if (!activeLecture) return;

    let cancelled = false;

    const initPlayer = () => {
      if (cancelled || !containerRef.current || !window.YT?.Player) return;

      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // ignore
        }
      }

      containerRef.current.innerHTML = "";
      const mount = document.createElement("div");
      mount.className = "w-full h-full";
      containerRef.current.appendChild(mount);

      const resumeStart =
        lectureIdx === 0 && initialWatchedSeconds > 10
          ? Math.floor(initialWatchedSeconds)
          : 0;

      playerRef.current = new window.YT.Player(mount, {
        videoId: activeLecture.videoId,
        playerVars: {
          autoplay: 1,
          rel: 0,
          modestbranding: 1,
          start: resumeStart
        },
        events: {
          onStateChange: (event) => {
            if (event.data === 0) {
              const dur = activeLecture.durationSeconds;
              onProgressSync(topic.id, activeLecture.id, dur, true);
              if (hasNextTopic) {
                onNextTopic();
              }
            } else if (event.data === 2) {
              const current = Math.floor(event.target.getCurrentTime?.() || 0);
              onProgressSync(topic.id, activeLecture.id, current);
            }
          },
          onError: () => {
            if (lectureIdx + 1 < lectures.length) {
              setLectureIdx((prev) => prev + 1);
            } else {
              setPlayerError(true);
            }
          }
        }
      });
    };

    if (window.YT?.Player) {
      initPlayer();
    } else {
      const existingScript = document.querySelector(
        'script[src="https://www.youtube.com/iframe_api"]'
      );
      if (!existingScript) {
        const tag = document.createElement("script");
        tag.src = "https://www.youtube.com/iframe_api";
        document.body.appendChild(tag);
      }
      const prevCallback = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (prevCallback) prevCallback();
        initPlayer();
      };
    }

    if (heartbeatRef.current) clearInterval(heartbeatRef.current);
    heartbeatRef.current = setInterval(() => {
      if (playerRef.current?.getCurrentTime) {
        const t = Math.floor(playerRef.current.getCurrentTime());
        if (t > 0) {
          onProgressSync(topic.id, activeLecture.id, t);
        }
      }
    }, 15000);

    return () => {
      cancelled = true;
      if (heartbeatRef.current) clearInterval(heartbeatRef.current);
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // ignore
        }
        playerRef.current = null;
      }
    };
  }, [activeLecture?.id, topic.id]);

  if (!activeLecture) {
    return (
      <div className="flex aspect-video items-center justify-center rounded-xl border border-white/10 bg-[#14141B] text-sm text-zinc-400">
        No video lecture attached to this topic yet.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-white/10 bg-[#14141B] shadow-2xl">
      <div className="relative aspect-video w-full bg-black">
        {playerError ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
            <AlertTriangle className="h-8 w-8 text-amber-400" />
            <p className="text-sm text-zinc-300">
              Embedded playback was blocked by the video owner.
            </p>
            <a
              href={activeLecture.videoUrl}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg bg-[#E50914] px-4 py-2 text-xs font-bold text-white"
            >
              Watch on YouTube
            </a>
          </div>
        ) : (
          <div ref={containerRef} className="h-full w-full" />
        )}
      </div>

      <div className="border-t border-white/10 px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-[#E50914]/20 px-2 py-0.5 text-[11px] font-bold text-[#E50914]">
                {activeLecture.channelName}
              </span>
            </div>
            <h2 className="mt-1 text-lg font-bold text-white">{topic.title}</h2>
            <p className="mt-0.5 text-xs text-zinc-400 truncate" title={activeLecture.title}>
              Playing: {activeLecture.title}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFeedbackOpen(true)}
              className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-zinc-300 transition hover:bg-white/10 hover:text-white"
            >
              <MessageSquareWarning className="h-3.5 w-3.5 text-amber-400" />
              Report / Feedback
            </button>

            <a
              href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
                `${topic.title} ${topic.description || ""}`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-zinc-300 transition hover:bg-white/10 hover:text-white"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              More on YT
            </a>

            <button
              type="button"
              onClick={() =>
                onProgressSync(
                  topic.id,
                  activeLecture.id,
                  activeLecture.durationSeconds,
                  !isCompleted
                )
              }
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                isCompleted
                  ? "border border-emerald-500/40 bg-emerald-600/20 text-emerald-400"
                  : "bg-white/10 text-white hover:bg-white/20"
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              {isCompleted ? "Completed" : "Mark Completed"}
            </button>

            {hasNextTopic && (
              <button
                type="button"
                onClick={onNextTopic}
                className="flex items-center gap-1.5 rounded-lg bg-[#E50914] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#f6121d]"
              >
                Next Topic
                <SkipForward className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Alternative Teachers / Sources Selector */}
        {lectures.length > 1 && (
          <div className="mt-4 border-t border-white/10 pt-3">
            <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              <Tv className="h-3.5 w-3.5 text-[#E50914]" />
              Alternative Lectures for This Topic ({lectures.length})
            </p>
            <div className="flex flex-wrap gap-2">
              {lectures.map((lec, idx) => {
                const selected = idx === lectureIdx;
                return (
                  <button
                    key={lec.id}
                    type="button"
                    onClick={() => {
                      setPlayerError(false);
                      setLectureIdx(idx);
                    }}
                    className={`rounded-lg border px-3 py-1.5 text-left text-xs transition ${
                      selected
                        ? "border-[#E50914] bg-[#E50914]/15 text-white"
                        : "border-white/10 bg-[#0B0B0F] text-zinc-400 hover:border-white/25 hover:text-white"
                    }`}
                  >
                    <span className="font-bold">{lec.channelName}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
      <FeedbackModal
        isOpen={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        topicTitle={topic.title}
        subjectName={topic.description || undefined}
      />
    </div>
  );
}
