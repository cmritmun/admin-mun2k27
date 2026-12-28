import { eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { participants } from "@/db/schema";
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
    const [updated] = await db
      .update(participants)
      .set({
        portfolio: null,
        portfolioAssignedAt: null,
        portfolioStatus: sql`case when ${participants.paymentStatus} = 'paid' then 'pending' else 'none' end`,
        updatedAt: new Date(),
      })
      .where(eq(participants.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json(
        { error: "Participant not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ participant: updated });
  } catch (err) {
    console.error("POST /api/participants/[id]/unassign-portfolio failed:", err);
    return NextResponse.json(
      { error: "Failed to move participant back to pending" },
      { status: 500 }
    );
  }
}
