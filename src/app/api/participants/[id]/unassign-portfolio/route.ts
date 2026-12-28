import { eq } from "drizzle-orm";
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
    const [existing] = await db
      .select()
      .from(participants)
      .where(eq(participants.id, id))
      .limit(1);

    if (!existing) {
      return NextResponse.json(
        { error: "Participant not found" },
        { status: 404 }
      );
    }

    const nextPortfolioStatus =
      existing.paymentStatus === "paid" ? "pending" : "none";

    const [updated] = await db
      .update(participants)
      .set({
        portfolio: null,
        portfolioAssignedAt: null,
        portfolioStatus: nextPortfolioStatus,
        updatedAt: new Date(),
      })
      .where(eq(participants.id, id))
      .returning();

    const stats = await getDashboardStats();
    return NextResponse.json({ participant: updated, stats });
  } catch (err) {
    console.error("POST /api/participants/[id]/unassign-portfolio failed:", err);
    return NextResponse.json(
      { error: "Failed to move participant back to pending" },
      { status: 500 }
    );
  }
}
