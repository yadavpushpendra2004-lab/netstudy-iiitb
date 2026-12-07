import { NextRequest, NextResponse } from "next/server";
import { getRequestSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getCachedOrFetch } from "@/lib/cache";

export async function GET(req: NextRequest) {
  const session = await getRequestSession(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { semesterId: true }
  });

  const semesterId = req.nextUrl.searchParams.get("semesterId") || user?.semesterId;
  if (!semesterId) {
    return NextResponse.json({ subjects: [], progress: {} });
  }

  // Read-heavy syllabus tree served from cache (Redis in production)
  const subjects = await getCachedOrFetch(`syllabus:sem:${semesterId}`, 300, async () => {
    const raw = await prisma.subject.findMany({
      where: { semesterId },
      orderBy: { code: "asc" },
      include: {
        units: {
          orderBy: { unitNumber: "asc" },
          include: {
            topics: {
              orderBy: { orderIndex: "asc" },
              include: {
                lectures: {
                  where: { isActive: true },
                  orderBy: { priorityRank: "asc" }
                }
              }
            }
          }
        }
      }
    });

    return raw.map((s) => ({
      ...s,
      referenceBooks: safeParseJsonArray(s.referenceBooks)
    }));
  });

  // User-specific progress fetched fresh
  const progressRows = await prisma.userProgress.findMany({
    where: { userId: session.userId },
    orderBy: { lastWatchedAt: "desc" }
  });

  const progressMap: Record<
    string,
    { topicId: string; lectureId: string | null; watchedSeconds: number; isCompleted: boolean; lastWatchedAt: string }
  > = {};
  for (const row of progressRows) {
    progressMap[row.topicId] = {
      topicId: row.topicId,
      lectureId: row.lectureId,
      watchedSeconds: row.watchedSeconds,
      isCompleted: row.isCompleted,
      lastWatchedAt: row.lastWatchedAt.toISOString()
    };
  }

  return NextResponse.json({ subjects, progress: progressMap });
}

function safeParseJsonArray(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
