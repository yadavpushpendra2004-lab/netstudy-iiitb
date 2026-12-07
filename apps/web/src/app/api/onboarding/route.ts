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
    const { instituteId, branchId, courseId, semesterId } = body;

    if (!instituteId || !branchId || !courseId || !semesterId) {
      return NextResponse.json(
        { error: "Please select institute, branch, course, and semester." },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id: session.userId },
      data: { instituteId, branchId, courseId, semesterId },
      select: {
        id: true,
        email: true,
        fullName: true,
        instituteId: true,
        branchId: true,
        courseId: true,
        semesterId: true
      }
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error("Onboarding error:", err);
    return NextResponse.json({ error: "Failed to save academic profile." }, { status: 500 });
  }
}
