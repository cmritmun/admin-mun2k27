import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { participants } from "@/db/schema";
import {
  formatZodError,
  updateParticipantSchema,
  uuidSchema,
} from "@/lib/validation";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid participant ID" }, { status: 400 });
  }

  try {
    const db = getDb();
    const [row] = await db
      .select()
      .from(participants)
      .where(eq(participants.id, id))
      .limit(1);

    if (!row) {
      return NextResponse.json(
        { error: "Participant not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ participant: row });
  } catch (err) {
    console.error("GET /api/participants/[id] failed:", err);
    return NextResponse.json(
      { error: "Failed to load participant" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid participant ID" }, { status: 400 });
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = updateParticipantSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: formatZodError(parsed.error) },
        { status: 400 }
      );
    }

    const db = getDb();
    const patch: Record<string, unknown> = { updatedAt: new Date() };
    if (parsed.data.name !== undefined) patch.name = parsed.data.name;
    if (parsed.data.email !== undefined)
      patch.email = parsed.data.email.toLowerCase();
    if (parsed.data.phone !== undefined) patch.phone = parsed.data.phone;
    if (parsed.data.delegateType !== undefined)
      patch.delegateType = parsed.data.delegateType;
    if (parsed.data.delegationType !== undefined)
      patch.delegationType = parsed.data.delegationType;
    if (parsed.data.feeAmount !== undefined)
      patch.feeAmount = parsed.data.feeAmount;
    if (parsed.data.committee !== undefined)
      patch.committee = parsed.data.committee;
    if (parsed.data.paymentLink !== undefined)
      patch.paymentLink = parsed.data.paymentLink;
    if (parsed.data.notes !== undefined) {
      patch.notes = parsed.data.notes?.trim() ? parsed.data.notes.trim() : null;
    }

    const [updated] = await db
      .update(participants)
      .set(patch)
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
    console.error("PATCH /api/participants/[id] failed:", err);
    return NextResponse.json(
      { error: "Failed to update participant" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid participant ID" }, { status: 400 });
  }

  try {
    const db = getDb();
    const [deleted] = await db
      .delete(participants)
      .where(eq(participants.id, id))
      .returning({ id: participants.id });

    if (!deleted) {
      return NextResponse.json(
        { error: "Participant not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ deletedId: deleted.id });
  } catch (err) {
    console.error("DELETE /api/participants/[id] failed:", err);
    return NextResponse.json(
      { error: "Failed to delete participant" },
      { status: 500 }
    );
  }
}
