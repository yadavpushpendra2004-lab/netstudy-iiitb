import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyEmailVerificationToken } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const token = String(body.token || "");
    if (!token) {
      return NextResponse.json({ error: "Verification token is required." }, { status: 400 });
    }

    const email = await verifyEmailVerificationToken(token);
    if (!email) {
      return NextResponse.json(
        { error: "Verification link is invalid or expired." },
        { status: 400 }
      );
    }

    await prisma.user.update({
      where: { email },
      data: { emailVerified: true }
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Verify email error:", err);
    return NextResponse.json({ error: "Email verification failed." }, { status: 500 });
  }
}
