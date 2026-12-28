import { desc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { emailLogs, participants } from "@/db/schema";
import { uuidSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  const participantId = request.nextUrl.searchParams.get("participantId");
  if (participantId && !uuidSchema.safeParse(participantId).success) {
    return NextResponse.json(
      { error: "Invalid participant ID" },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const baseSelection = {
      id: emailLogs.id,
      participantId: emailLogs.participantId,
      participantName: participants.name,
      emailType: emailLogs.emailType,
      toEmail: emailLogs.toEmail,
      subject: emailLogs.subject,
      paymentLink: emailLogs.paymentLink,
      deliveryMode: emailLogs.deliveryMode,
      status: emailLogs.status,
      providerMessageId: emailLogs.providerMessageId,
      errorMessage: emailLogs.errorMessage,
      sentAt: emailLogs.sentAt,
    };

    const rows = participantId
      ? await db
          .select({
            ...baseSelection,
            bodyHtml: emailLogs.bodyHtml,
            bodyText: emailLogs.bodyText,
          })
          .from(emailLogs)
          .leftJoin(participants, eq(emailLogs.participantId, participants.id))
          .where(eq(emailLogs.participantId, participantId))
          .orderBy(desc(emailLogs.sentAt))
          .limit(50)
      : await db
          .select(baseSelection)
          .from(emailLogs)
          .leftJoin(participants, eq(emailLogs.participantId, participants.id))
          .orderBy(desc(emailLogs.sentAt))
          .limit(200);

    return NextResponse.json({ logs: rows });
  } catch (err) {
    console.error("GET /api/email-logs failed:", err);
    return NextResponse.json(
      { error: "Failed to load email logs" },
      { status: 500 }
    );
  }
}
