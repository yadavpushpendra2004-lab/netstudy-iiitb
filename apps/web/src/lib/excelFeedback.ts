import fs from "node:fs";
import path from "node:path";
import * as XLSX from "xlsx";
import { prisma } from "@/lib/prisma";

export async function buildFeedbackWorkbookBuffer(): Promise<Buffer> {
  const rows = await prisma.feedback.findMany({
    orderBy: { createdAt: "desc" }
  });

  const sheetData = rows.map((r, idx) => ({
    "S.No": idx + 1,
    Date: r.createdAt.toISOString().replace("T", " ").slice(0, 19),
    "Student Name": r.userName,
    Email: r.userEmail || "-",
    "Subject Code": r.subjectCode || "-",
    "Subject Name": r.subjectName || "-",
    Topic: r.topicTitle || "-",
    Category: r.category,
    Rating: r.rating,
    Comment: r.comment,
    "Page URL": r.pageUrl || "-"
  }));

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(
    sheetData.length > 0
      ? sheetData
      : [
          {
            "S.No": "",
            Date: "",
            "Student Name": "",
            Email: "",
            "Subject Code": "",
            "Subject Name": "",
            Topic: "",
            Category: "",
            Rating: "",
            Comment: "No feedback submitted yet.",
            "Page URL": ""
          }
        ]
  );

  ws["!cols"] = [
    { wch: 6 },
    { wch: 20 },
    { wch: 20 },
    { wch: 28 },
    { wch: 14 },
    { wch: 30 },
    { wch: 30 },
    { wch: 18 },
    { wch: 8 },
    { wch: 48 },
    { wch: 30 }
  ];

  XLSX.utils.book_append_sheet(wb, ws, "NetStudy Feedback");
  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

/**
 * When running locally (not on read-only serverless), also persists netstudy-feedback.xlsx on disk.
 */
export async function syncLocalExcelFile(): Promise<void> {
  if (process.env.VERCEL) return;
  try {
    const buf = await buildFeedbackWorkbookBuffer();
    const outDir = path.resolve(process.cwd(), "data");
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, "netstudy-feedback.xlsx"), buf);
  } catch {
    // Ignore on read-only filesystems
  }
}
