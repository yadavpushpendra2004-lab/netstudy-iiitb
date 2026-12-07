import { execSync } from "node:child_process";

const dbUrl = process.env.DATABASE_URL || "";
const isPostgres = dbUrl.startsWith("postgres://") || dbUrl.startsWith("postgresql://");
const schemaPath = isPostgres ? "prisma/schema.postgresql.prisma" : "prisma/schema.prisma";

console.log(`[NetStudy] Generating Prisma Client using ${schemaPath}...`);
execSync(`npx prisma generate --schema=${schemaPath}`, { stdio: "inherit" });
