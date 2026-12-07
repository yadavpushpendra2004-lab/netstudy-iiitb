import { execSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";

const dbUrl = process.env.DATABASE_URL || "";
if (!dbUrl.startsWith("postgres")) {
  console.log("[NetStudy] Skipping remote seed-if-empty (not Postgres).");
  process.exit(0);
}

const prisma = new PrismaClient();
try {
  const count = await prisma.institute.count();
  const mcaTopics = await prisma.topic.count({
    where: { unit: { subject: { semester: { course: { branch: { code: "MCA" } } } } } }
  });
  if (count === 0 || mcaTopics < 2000) {
    console.log(`[NetStudy] Seeding/updating IIIT Bhopal catalog (institutes=${count}, mcaTopics=${mcaTopics})...`);
    execSync("node prisma/seed.mjs", { stdio: "inherit" });
  } else {
    console.log(`[NetStudy] Database up to date (${count} institute(s), ${mcaTopics} MCA topics). Skipping.`);
  }
} finally {
  await prisma.$disconnect();
}
