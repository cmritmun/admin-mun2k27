import { NextResponse } from "next/server";
import { sendEmailForParticipant } from "@/lib/data";
import { formatZodError, sendEmailSchema, uuidSchema } from "@/lib/validation";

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
    const parsed = sendEmailSchema.safeParse(raw ?? {});
    if (!parsed.success) {
      return NextResponse.json(
        { error: formatZodError(parsed.error) },
        { status: 400 }
      );
    }

    const result = await sendEmailForParticipant(id, {
      paymentLinkOverride: parsed.data.paymentLink,
      committeeOverride: parsed.data.committee,
      delegateTypeOverride: parsed.data.delegateType,
      delegationTypeOverride: parsed.data.delegationType,
      feeAmountOverride: parsed.data.feeAmount,
      subjectOverride: parsed.data.subject,
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error, log: result.log },
        { status: result.status }
      );
    }

    return NextResponse.json({
      participant: result.participant,
      log: result.log,
      delivery: result.delivery,
    });
  } catch (err) {
    console.error("POST /api/participants/[id]/send-email failed:", err);
    return NextResponse.json(
      { error: "Failed to send email" },
      { status: 500 }
    );
  }
}
