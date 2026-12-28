import { NextResponse } from "next/server";
import { getDashboardStats } from "@/lib/data";
import { getEmailConfigStatus } from "@/lib/email";

export async function GET() {
  try {
    const stats = await getDashboardStats();
    return NextResponse.json({
      stats,
      emailConfig: getEmailConfigStatus(),
    });
  } catch (err) {
    console.error("GET /api/stats failed:", err);
    return NextResponse.json(
      { error: "Failed to load stats" },
      { status: 500 }
    );
  }
}
