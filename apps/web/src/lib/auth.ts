import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";

const rawSecret = process.env.JWT_SECRET;
if (process.env.NODE_ENV === "production" && !rawSecret) {
  console.warn("[NetStudy Auth] WARNING: JWT_SECRET is not set in production!");
}
const SECRET = new TextEncoder().encode(
  rawSecret || "syllastream-dev-secret-change-in-production-2026"
);

export const SESSION_COOKIE_NAME = "netstudy_session";
const LEGACY_COOKIE_NAME = "syllastream_session";

export interface SessionPayload {
  userId: string;
  email: string;
}

const ADMIN_EMAILS = new Set(
  (process.env.ADMIN_EMAILS || "yadavpushpendra2004@gmail.com")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
);

export function isCreatorAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.has(email.trim().toLowerCase());
}

export async function requireAdminSession(req: NextRequest): Promise<SessionPayload | null> {
  const session = await getRequestSession(req);
  if (!session) return null;
  if (isCreatorAdminEmail(session.email)) return session;
  return null;
}

export async function signSessionToken(
  payload: SessionPayload,
  rememberMe = true
): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(rememberMe ? "30d" : "1d")
    .sign(SECRET);
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET);
    if (typeof payload.userId === "string" && typeof payload.email === "string") {
      return { userId: payload.userId, email: payload.email };
    }
    return null;
  } catch {
    return null;
  }
}

export async function getCurrentSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token =
    cookieStore.get(SESSION_COOKIE_NAME)?.value ||
    cookieStore.get(LEGACY_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function getRequestSession(req: NextRequest): Promise<SessionPayload | null> {
  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    const verified = await verifySessionToken(token);
    if (verified) return verified;
  }
  return getCurrentSession();
}

export function setSessionCookie(
  res: NextResponse,
  token: string,
  rememberMe = true
): void {
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: rememberMe ? 60 * 60 * 24 * 30 : 60 * 60 * 24
  });
}

/**
 * Embeds a short prefix of the current passwordHash so the token becomes
 * single-use and automatically invalidates as soon as the password changes.
 */
export async function signPasswordResetToken(
  email: string,
  passwordHash: string
): Promise<string> {
  return new SignJWT({
    email,
    purpose: "password_reset",
    ph: passwordHash.slice(0, 16)
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(SECRET);
}

export async function verifyPasswordResetToken(
  token: string
): Promise<{ email: string; ph: string } | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET);
    if (
      payload.purpose === "password_reset" &&
      typeof payload.email === "string" &&
      typeof payload.ph === "string"
    ) {
      return { email: payload.email, ph: payload.ph };
    }
    return null;
  } catch {
    return null;
  }
}

export async function signEmailVerificationToken(email: string): Promise<string> {
  return new SignJWT({ email, purpose: "email_verify" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(SECRET);
}

export async function verifyEmailVerificationToken(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET);
    if (payload.purpose === "email_verify" && typeof payload.email === "string") {
      return payload.email;
    }
    return null;
  } catch {
    return null;
  }
}
