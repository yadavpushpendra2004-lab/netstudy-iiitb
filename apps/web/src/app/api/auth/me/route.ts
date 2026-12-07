import { NextRequest, NextResponse } from "next/server";
import { getRequestSession, isCreatorAdminEmail } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await getRequestSession(req);
  if (!session) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      email: true,
      fullName: true,
      instituteId: true,
      branchId: true,
      courseId: true,
      semesterId: true,
      institute: { select: { name: true, shortCode: true } },
      branch: { select: { name: true, code: true } },
      course: { select: { name: true, degreeType: true } },
      semester: { select: { number: true } }
    }
  });

  if (!user) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  return NextResponse.json({
    user: {
      ...user,
      isAdmin: isCreatorAdminEmail(user.email)
    }
  });
}
