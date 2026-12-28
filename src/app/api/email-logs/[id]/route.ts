import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { emailLogs, participants } from "@/db/schema";
import { uuidSchema } from "@/lib/validation";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid email log ID" }, { status: 400 });
  }

  try {
    const db = getDb();
    const [row] = await db
      .select({
        id: emailLogs.id,
        participantId: emailLogs.participantId,
        participantName: participants.name,
        emailType: emailLogs.emailType,
        toEmail: emailLogs.toEmail,
        subject: emailLogs.subject,
        paymentLink: emailLogs.paymentLink,
        bodyHtml: emailLogs.bodyHtml,
        bodyText: emailLogs.bodyText,
        deliveryMode: emailLogs.deliveryMode,
        status: emailLogs.status,
        providerMessageId: emailLogs.providerMessageId,
        errorMessage: emailLogs.errorMessage,
        sentAt: emailLogs.sentAt,
      })
      .from(emailLogs)
      .leftJoin(participants, eq(emailLogs.participantId, participants.id))
      .where(eq(emailLogs.id, id))
      .limit(1);

    if (!row) {
      return NextResponse.json(
        { error: "Email log not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ log: row });
  } catch (err) {
    console.error("GET /api/email-logs/[id] failed:", err);
    return NextResponse.json(
      { error: "Failed to load email log" },
      { status: 500 }
    );
  }
}
