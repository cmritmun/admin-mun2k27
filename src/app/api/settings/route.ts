import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { settings } from "@/db/schema";
import {
  ensureSettings,
  invalidateSettingsCache,
  setSettingsCache,
} from "@/lib/data";
import { getEmailConfigStatus } from "@/lib/email";
import { formatZodError, updateSettingsSchema } from "@/lib/validation";

export async function GET() {
  try {
    const appSettings = await ensureSettings();
    return NextResponse.json({
      settings: appSettings,
      emailConfig: getEmailConfigStatus(),
    });
  } catch (err) {
    console.error("GET /api/settings failed:", err);
    return NextResponse.json(
      { error: "Failed to load settings" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = updateSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: formatZodError(parsed.error) },
        { status: 400 }
      );
    }

    await ensureSettings();
    const db = getDb();
    const [updated] = await db
      .update(settings)
      .set({
        eventName: parsed.data.eventName,
        bannerUrl: parsed.data.bannerUrl,
        defaultPaymentLink: parsed.data.defaultPaymentLink,
        bankName: parsed.data.bankName,
        accountName: parsed.data.accountName,
        accountNumber: parsed.data.accountNumber,
        ifscCode: parsed.data.ifscCode,
        emailSubjectTemplate: parsed.data.emailSubjectTemplate,
        emailBodyTemplate: parsed.data.emailBodyTemplate,
        portfolioEmailSubjectTemplate: parsed.data.portfolioEmailSubjectTemplate,
        portfolioEmailBodyTemplate: parsed.data.portfolioEmailBodyTemplate,
        updatedAt: new Date(),
      })
      .where(eq(settings.id, 1))
      .returning();

    if (updated) {
      setSettingsCache(updated);
    } else {
      invalidateSettingsCache();
    }

    return NextResponse.json({
      settings: updated,
      emailConfig: getEmailConfigStatus(),
    });
  } catch (err) {
    console.error("PATCH /api/settings failed:", err);
    return NextResponse.json(
      { error: "Failed to save settings" },
      { status: 500 }
    );
  }
}
