import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCachedOrFetch } from "@/lib/cache";

export async function GET() {
  const institutes = await getCachedOrFetch("institutes:tree", 300, async () => {
    return prisma.institute.findMany({
      include: {
        branches: {
          orderBy: { code: "asc" },
          include: {
            courses: {
              include: {
                semesters: {
                  orderBy: { number: "asc" }
                }
              }
            }
          }
        }
      },
      orderBy: { name: "asc" }
    });
  });

  return NextResponse.json({ institutes });
}
