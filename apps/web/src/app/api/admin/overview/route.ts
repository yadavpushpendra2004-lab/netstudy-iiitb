import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const admin = await requireAdminSession(req);
  if (!admin) {
    return NextResponse.json({ error: "Forbidden: Creator Admin only" }, { status: 403 });
  }

  const [
    totalUsers,
    totalSubjects,
    totalTopics,
    totalLectures,
    totalFeedback,
    totalProgress,
    feedbacks,
    users
  ] = await Promise.all([
    prisma.user.count(),
    prisma.subject.count(),
    prisma.topic.count(),
    prisma.lecture.count(),
    prisma.feedback.count(),
    prisma.userProgress.count({ where: { isCompleted: true } }),
    prisma.feedback.findMany({ orderBy: { createdAt: "desc" }, take: 200 }),
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        fullName: true,
        email: true,
        createdAt: true,
        branch: { select: { code: true } },
        semester: { select: { number: true } },
        _count: { select: { progress: true } }
      }
    })
  ]);

  return NextResponse.json({
    stats: {
      totalUsers,
      totalSubjects,
      totalTopics,
      totalLectures,
      totalFeedback,
      completedTopicsCount: totalProgress
    },
    feedbacks,
    users
  });
}
