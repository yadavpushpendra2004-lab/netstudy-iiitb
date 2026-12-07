import { NextRequest, NextResponse } from "next/server";
import { getRequestSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { syncLocalExcelFile } from "@/lib/excelFeedback";

export async function POST(req: NextRequest) {
  try {
    const session = await getRequestSession(req);
    const body = await req.json();

    const comment = String(body.comment || "").trim();
    const category = String(body.category || "General Feedback").trim();
    const rating = Math.min(5, Math.max(1, Math.floor(Number(body.rating || 5))));
    const subjectCode = body.subjectCode ? String(body.subjectCode) : null;
    const subjectName = body.subjectName ? String(body.subjectName) : null;
    const topicTitle = body.topicTitle ? String(body.topicTitle) : null;
    const pageUrl = body.pageUrl ? String(body.pageUrl) : null;

    if (!comment || comment.length < 3) {
      return NextResponse.json(
        { error: "Please enter a feedback comment (at least 3 characters)." },
        { status: 400 }
      );
    }

    let userName = String(body.userName || "Student").trim();
    let userEmail = String(body.userEmail || "").trim();

    if (session?.userId) {
      const user = await prisma.user.findUnique({
        where: { id: session.userId },
        select: { fullName: true, email: true }
      });
      if (user) {
        userName = user.fullName;
        userEmail = user.email;
      }
    }

    const record = await prisma.feedback.create({
      data: {
        userId: session?.userId || null,
        userName,
        userEmail,
        subjectCode,
        subjectName,
        topicTitle,
        category,
        rating,
        comment,
        pageUrl
      }
    });

    await syncLocalExcelFile();

    return NextResponse.json({ ok: true, feedback: record });
  } catch (err) {
    console.error("Feedback submit error:", err);
    return NextResponse.json({ error: "Failed to save feedback." }, { status: 500 });
  }
}

export async function GET() {
  const count = await prisma.feedback.count();
  return NextResponse.json({ count });
}
