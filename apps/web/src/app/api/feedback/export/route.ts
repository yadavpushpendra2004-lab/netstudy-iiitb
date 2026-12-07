import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { buildFeedbackWorkbookBuffer } from "@/lib/excelFeedback";

export async function GET(req: NextRequest) {
  const admin = await requireAdminSession(req);
  if (!admin) {
    return NextResponse.json(
      { error: "Creator Admin access required to export feedback." },
      { status: 403 }
    );
  }

  try {
    const buffer = await buildFeedbackWorkbookBuffer();
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="netstudy-feedback.xlsx"',
        "Cache-Control": "no-store"
      }
    });
  } catch (err) {
    console.error("Feedback export error:", err);
    return NextResponse.json({ error: "Failed to export Excel file." }, { status: 500 });
  }
}
