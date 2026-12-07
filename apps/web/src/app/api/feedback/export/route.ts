import { NextResponse } from "next/server";
import { buildFeedbackWorkbookBuffer } from "@/lib/excelFeedback";

export async function GET() {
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
