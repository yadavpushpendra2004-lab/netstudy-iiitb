import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  setSessionCookie,
  signEmailVerificationToken,
  signSessionToken
} from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { isEmailDeliveryConfigured, sendAuthEmail } from "@/lib/mailer";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const ipLimit = await checkRateLimit(`register:ip:${ip}`, 10, 60);
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: "Too many registration attempts. Please wait a minute." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const fullName = String(body.fullName || "").trim();
    const rememberMe = body.rememberMe !== false;

    if (!email || !password || !fullName) {
      return NextResponse.json(
        { error: "Full name, email, and password are required." },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters long." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in instead." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const emailConfigured = isEmailDeliveryConfigured();

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        fullName,
        emailVerified: !emailConfigured
      }
    });

    if (emailConfigured) {
      const verifyToken = await signEmailVerificationToken(email);
      const origin = new URL(req.url).origin;
      const verifyUrl = `${origin}/verify-email?token=${encodeURIComponent(verifyToken)}`;
      await sendAuthEmail({
        to: email,
        subject: "Verify your NetStudy email",
        html: `<p>Hi ${fullName},</p><p>Welcome to <strong>NetStudy</strong>! Click the link below to verify your email address:</p><p><a href="${verifyUrl}">Verify Email Address</a></p><p>This link expires in 24 hours.</p>`
      });
    }

    const token = await signSessionToken({ userId: user.id, email: user.email }, rememberMe);
    const res = NextResponse.json({
      token,
      requiresEmailVerification: emailConfigured,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        emailVerified: user.emailVerified,
        instituteId: user.instituteId,
        branchId: user.branchId,
        courseId: user.courseId,
        semesterId: user.semesterId
      }
    });

    setSessionCookie(res, token, rememberMe);
    return res;
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Registration failed." }, { status: 500 });
  }
}
