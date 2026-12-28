import { NextResponse } from "next/server";
import {
  getDashboardStats,
  sendPortfolioEmailForParticipant,
} from "@/lib/data";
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
    const result = await sendPortfolioEmailForParticipant(id);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error, log: result.log },
        { status: result.status }
      );
    }

    const stats = await getDashboardStats();
    return NextResponse.json({
      participant: result.participant,
      log: result.log,
      delivery: result.delivery,
      stats,
    });
  } catch (err) {
    console.error(
      "POST /api/participants/[id]/send-portfolio-email failed:",
      err
    );
    return NextResponse.json(
      { error: "Failed to send portfolio allocation email" },
      { status: 500 }
    );
  }
}
