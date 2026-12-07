import { NextRequest, NextResponse } from "next/server";
import { getRequestSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const session = await getRequestSession(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const topicId = String(body.topicId || "");
    const lectureId = body.lectureId ? String(body.lectureId) : null;
    const watchedSeconds = Math.max(0, Math.floor(Number(body.watchedSeconds || 0)));
    const isCompleted = typeof body.isCompleted === "boolean" ? body.isCompleted : undefined;

    if (!topicId) {
      return NextResponse.json({ error: "topicId is required" }, { status: 400 });
    }

    const existing = await prisma.userProgress.findUnique({
      where: { userId_topicId: { userId: session.userId, topicId } }
    });

    const record = await prisma.userProgress.upsert({
      where: { userId_topicId: { userId: session.userId, topicId } },
      update: {
        lectureId: lectureId ?? existing?.lectureId ?? null,
        watchedSeconds: Math.max(watchedSeconds, existing?.watchedSeconds ?? 0),
        isCompleted: isCompleted !== undefined ? isCompleted : existing?.isCompleted ?? false,
        lastWatchedAt: new Date()
      },
      create: {
        userId: session.userId,
        topicId,
        lectureId,
        watchedSeconds,
        isCompleted: isCompleted ?? false,
        lastWatchedAt: new Date()
      }
    });

    return NextResponse.json({ progress: record });
  } catch (err) {
    console.error("Progress update error:", err);
    return NextResponse.json({ error: "Failed to save progress" }, { status: 500 });
  }
}
