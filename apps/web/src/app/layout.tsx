import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NetStudy | IIIT Bhopal Syllabus Streaming Platform",
  description:
    "Netflix-style syllabus streaming platform for IIIT Bhopal students. Watch every unit & topic in sequence and track your exam readiness."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#0B0B0F] text-zinc-100 antialiased">{children}</body>
    </html>
  );
}
