import { eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { participants } from "@/db/schema";
import { getDashboardStats } from "@/lib/data";
import { uuidSchema } from "@/lib/validation";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid participant ID" }, { status: 400 });
  }

  try {
    const db = getDb();
    const now = new Date();

    const [updated] = await db
      .update(participants)
      .set({
        paymentStatus: "paid",
        paidAt: sql`coalesce(${participants.paidAt}, ${now.toISOString()}::timestamptz)`,
        portfolioStatus: sql`case when ${participants.portfolioStatus} = 'none' then 'pending' else ${participants.portfolioStatus} end`,
        updatedAt: now,
      })
      .where(eq(participants.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json(
        { error: "Participant not found" },
        { status: 404 }
      );
    }

    const stats = await getDashboardStats();
    return NextResponse.json({ participant: updated, stats });
  } catch (err) {
    console.error("POST /api/participants/[id]/mark-paid failed:", err);
    return NextResponse.json(
      { error: "Failed to mark payment as done" },
      { status: 500 }
    );
  }
}
