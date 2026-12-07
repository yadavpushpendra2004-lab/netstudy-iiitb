import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { signPasswordResetToken } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { isEmailDeliveryConfigured, sendAuthEmail } from "@/lib/mailer";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();

    if (!email) {
      return NextResponse.json({ error: "Email is required." }, { status: 400 });
    }

    const ip = getClientIp(req);
    const limit = await checkRateLimit(`forgot:${ip}:${email}`, 5, 300);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many reset requests. Please wait a few minutes." },
        { status: 429 }
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (user && isEmailDeliveryConfigured()) {
      const resetToken = await signPasswordResetToken(user.email, user.passwordHash);
      const origin = new URL(req.url).origin;
      const resetUrl = `${origin}/reset-password?token=${encodeURIComponent(resetToken)}`;

      await sendAuthEmail({
        to: user.email,
        subject: "Reset your NetStudy password",
        html: `<p>Hi ${user.fullName},</p><p>We received a request to reset your <strong>NetStudy</strong> password. Click the link below (valid for 15 minutes):</p><p><a href="${resetUrl}">Reset Password</a></p><p>If you did not request this, you can safely ignore this email.</p>`
      });
    }

    // Never leak account existence or reset tokens in the HTTP response
    return NextResponse.json({
      ok: true,
      emailConfigured: isEmailDeliveryConfigured(),
      message:
        "If an account exists for that email, a password reset link has been sent."
    });
  } catch (err) {
    console.error("Forgot password error:", err);
    return NextResponse.json({ error: "Could not process password reset." }, { status: 500 });
  }
}
