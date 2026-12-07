import fs from "node:fs";
import { execSync } from "node:child_process";

const envLocal = fs.readFileSync(".env.local", "utf-8");
let dbUrl = "";
let dbUrlUnpooled = "";
for (const line of envLocal.split(/\r?\n/)) {
  if (line.startsWith("DATABASE_URL=")) {
    dbUrl = line.slice("DATABASE_URL=".length).trim().replace(/^["']|["']$/g, "");
  }
  if (line.startsWith("DATABASE_URL_UNPOOLED=")) {
    dbUrlUnpooled = line.slice("DATABASE_URL_UNPOOLED=".length).trim().replace(/^["']|["']$/g, "");
  }
}

if (!dbUrl.startsWith("postgres")) {
  throw new Error("PostgreSQL DATABASE_URL not found in .env.local");
}

const pushEnv = { ...process.env, DATABASE_URL: dbUrlUnpooled || dbUrl };
const seedEnv = { ...process.env, DATABASE_URL: dbUrl };

console.log("1. Generating Prisma Client for PostgreSQL...");
execSync("npx prisma generate --schema=prisma/schema.postgresql.prisma", { stdio: "inherit", env: seedEnv });

console.log("2. Pushing schema to Neon PostgreSQL (unpooled)...");
try {
  execSync("npx prisma db push --schema=prisma/schema.postgresql.prisma --skip-generate", { stdio: "inherit", env: pushEnv });
} catch {
  console.log("Retrying db push after Neon wake-up...");
  execSync("npx prisma db push --schema=prisma/schema.postgresql.prisma --skip-generate", { stdio: "inherit", env: pushEnv });
}

console.log("3. Seeding IIIT Bhopal UG/PG catalog into Neon PostgreSQL...");
execSync("node prisma/seed.mjs", { stdio: "inherit", env: seedEnv });
