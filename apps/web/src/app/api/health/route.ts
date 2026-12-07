import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const instituteCount = await prisma.institute.count();
    return NextResponse.json({
      status: "ok",
      app: "NetStudy",
      institutes: instituteCount
    });
  } catch (err) {
    console.error("Healthcheck error:", err);
    return NextResponse.json({ status: "error" }, { status: 500 });
  }
}
