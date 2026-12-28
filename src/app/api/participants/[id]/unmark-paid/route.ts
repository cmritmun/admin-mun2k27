import { and, eq, ne, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { participants } from "@/db/schema";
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
    const force = parsed.data.force;

    const [updated] = await db
      .update(participants)
      .set({
        paymentStatus: sql`case when ${participants.lastEmailSentAt} is not null then 'mail_sent' else 'draft' end`,
        paidAt: null,
        portfolioStatus: "none",
        ...(force ? { portfolio: null, portfolioAssignedAt: null } : {}),
        updatedAt: new Date(),
      })
      .where(
        force
          ? eq(participants.id, id)
          : and(
              eq(participants.id, id),
              ne(participants.portfolioStatus, "assigned")
            )
      )
      .returning();

    if (!updated) {
      const [exists] = await db
        .select({ portfolioStatus: participants.portfolioStatus })
        .from(participants)
        .where(eq(participants.id, id))
        .limit(1);

      if (!exists) {
        return NextResponse.json(
          { error: "Participant not found" },
          { status: 404 }
        );
      }
      return NextResponse.json(
        {
          error:
            "This participant already has an assigned portfolio. Unassign the portfolio first before reverting payment.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json({ participant: updated });
  } catch (err) {
    console.error("POST /api/participants/[id]/unmark-paid failed:", err);
    return NextResponse.json(
      { error: "Failed to revert payment status" },
      { status: 500 }
    );
  }
}
