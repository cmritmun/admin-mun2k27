import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { participants } from "@/db/schema";
import {
  getDashboardStats,
  sendPortfolioEmailForParticipant,
} from "@/lib/data";
import {
  assignPortfolioSchema,
  formatZodError,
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
    const body = await request.json().catch(() => null);
    const parsed = assignPortfolioSchema.safeParse(body);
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

    if (existing.paymentStatus !== "paid") {
      return NextResponse.json(
        {
          error:
            "Mark payment as done before assigning a committee and portfolio.",
        },
        { status: 409 }
      );
    }

    const now = new Date();
    const [updated] = await db
      .update(participants)
      .set({
        committee: parsed.data.committee,
        portfolio: parsed.data.portfolio,
        portfolioStatus: "assigned",
        portfolioAssignedAt: now,
        updatedAt: now,
      })
      .where(eq(participants.id, id))
      .returning();

    let emailResult: {
      ok: boolean;
      deliveryMode?: string;
      status?: string;
      error?: string;
    } | null = null;
    let finalParticipant = updated;

    if (parsed.data.sendEmail) {
      const sent = await sendPortfolioEmailForParticipant(id);
      if (sent.ok) {
        finalParticipant = sent.participant;
        emailResult = {
          ok: true,
          deliveryMode: sent.delivery.deliveryMode,
          status: sent.delivery.status,
        };
      } else {
        emailResult = {
          ok: false,
          error: sent.error,
        };
      }
    }

    const stats = await getDashboardStats();
    return NextResponse.json({
      participant: finalParticipant,
      emailResult,
      stats,
    });
  } catch (err) {
    console.error("POST /api/participants/[id]/assign-portfolio failed:", err);
    return NextResponse.json(
      { error: "Failed to assign portfolio" },
      { status: 500 }
    );
  }
}
