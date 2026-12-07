import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { invalidateCache } from "@/lib/cache";

function extractYouTubeId(input: string): string {
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const u = new URL(trimmed);
    if (u.hostname.includes("youtu.be")) {
      return u.pathname.replace("/", "").slice(0, 11);
    }
    const v = u.searchParams.get("v");
    if (v) return v.slice(0, 11);
  } catch {
    // ignore
  }
  return "";
}

export async function GET(req: NextRequest) {
  const admin = await requireAdminSession(req);
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const q = (req.nextUrl.searchParams.get("q") || "").trim();
  if (q.length < 2) {
    return NextResponse.json({ topics: [] });
  }

  const topics = await prisma.topic.findMany({
    where: {
      OR: [
        { title: { contains: q } },
        { unit: { subject: { name: { contains: q } } } },
        { unit: { subject: { code: { contains: q } } } }
      ]
    },
    take: 25,
    include: {
      unit: {
        select: {
          unitNumber: true,
          subject: { select: { code: true, name: true, semesterId: true } }
        }
      },
      lectures: { orderBy: { priorityRank: "asc" } }
    }
  });

  return NextResponse.json({ topics });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdminSession(req);
  if (!admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const topicId = String(body.topicId || "");
  const videoInput = String(body.videoUrl || "");
  const channelName = String(body.channelName || "Curated Lecture").trim();
  const title = String(body.title || "Updated Lecture").trim();
  const replaceExisting = body.replaceExisting !== false;

  const videoId = extractYouTubeId(videoInput);
  if (!topicId || !videoId) {
    return NextResponse.json(
      { error: "Valid topicId and YouTube URL or 11-char videoId are required." },
      { status: 400 }
    );
  }

  if (replaceExisting) {
    await prisma.lecture.deleteMany({ where: { topicId, priorityRank: 1 } });
  }

  const lecture = await prisma.lecture.create({
    data: {
      topicId,
      title,
      sourceType: "youtube",
      videoId,
      videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
      channelName,
      durationSeconds: 720,
      priorityRank: replaceExisting ? 1 : 2,
      isActive: true
    }
  });

  invalidateCache("syllabus:");
  return NextResponse.json({ ok: true, lecture });
}
