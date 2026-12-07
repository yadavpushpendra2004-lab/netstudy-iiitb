import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { setSessionCookie, signSessionToken } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { isEmailDeliveryConfigured } from "@/lib/mailer";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const rememberMe = body.rememberMe !== false;

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required.", code: "MISSING_FIELDS" },
        { status: 400 }
      );
    }

    const ip = getClientIp(req);
    const [ipLimit, emailLimit] = await Promise.all([
      checkRateLimit(`login:ip:${ip}`, 20, 60),
      checkRateLimit(`login:email:${email}`, 8, 60)
    ]);

    if (!ipLimit.allowed || !emailLimit.allowed) {
      return NextResponse.json(
        {
          error: "Too many login attempts. Please wait a minute and try again.",
          code: "RATE_LIMITED"
        },
        { status: 429 }
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json(
        {
          error: "No account found with this email. Please create an account first.",
          code: "USER_NOT_FOUND"
        },
        { status: 404 }
      );
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        {
          error: "Incorrect password. Please check your password or reset it.",
          code: "INVALID_PASSWORD"
        },
        { status: 401 }
      );
    }

    if (isEmailDeliveryConfigured() && !user.emailVerified) {
      return NextResponse.json(
        {
          error: "Please verify your email address using the link we sent you before signing in.",
          code: "EMAIL_NOT_VERIFIED"
        },
        { status: 403 }
      );
    }

    const token = await signSessionToken({ userId: user.id, email: user.email }, rememberMe);
    const res = NextResponse.json({
      token,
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
    console.error("Login error:", err);
    return NextResponse.json({ error: "Login failed. Please try again." }, { status: 500 });
  }
}
