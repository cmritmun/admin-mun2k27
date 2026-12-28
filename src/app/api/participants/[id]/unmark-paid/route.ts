import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { participants } from "@/db/schema";
import { getDashboardStats } from "@/lib/data";
import {
  formatZodError,
  unmarkPaidSchema,
  uuidSchema,
} from "@/lib/validation";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid participant ID" }, { status: 400 });
  }

  try {
    const raw = await request.json().catch(() => ({}));
    const parsed = unmarkPaidSchema.safeParse(raw ?? {});
    if (!parsed.success) {
      return NextResponse.json(
        { error: formatZodError(parsed.error) },
        { status: 400 }
      );
    }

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

    if (existing.portfolioStatus === "assigned" && !parsed.data.force) {
      return NextResponse.json(
        {
          error:
            "This participant already has an assigned portfolio. Unassign the portfolio first before reverting payment.",
        },
        { status: 409 }
      );
    }

    const nextPaymentStatus = existing.lastEmailSentAt ? "mail_sent" : "draft";
    const [updated] = await db
      .update(participants)
      .set({
        paymentStatus: nextPaymentStatus,
        paidAt: null,
        portfolioStatus: "none",
        portfolio: parsed.data.force ? null : existing.portfolio,
        portfolioAssignedAt: parsed.data.force
          ? null
          : existing.portfolioAssignedAt,
        updatedAt: new Date(),
      })
      .where(eq(participants.id, id))
      .returning();

    const stats = await getDashboardStats();
    return NextResponse.json({ participant: updated, stats });
  } catch (err) {
    console.error("POST /api/participants/[id]/unmark-paid failed:", err);
    return NextResponse.json(
      { error: "Failed to revert payment status" },
      { status: 500 }
    );
  }
}
