import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import {
  participants,
  type DelegateType,
  type DelegationType,
  type PaymentStatus,
  type PortfolioStatus,
} from "@/db/schema";
import { isCommitteeCode } from "@/lib/committees";
import {
  computeStatsFromRows,
  getDashboardStats,
  listParticipants,
  sendEmailForParticipant,
} from "@/lib/data";
import { getEmailConfigStatus } from "@/lib/email";
import { createParticipantSchema, formatZodError } from "@/lib/validation";

const VALID_PAYMENT_STATUSES = new Set<PaymentStatus>([
  "draft",
  "mail_sent",
  "paid",
]);
const VALID_PORTFOLIO_STATUSES = new Set<PortfolioStatus>([
  "none",
  "pending",
  "assigned",
]);
const VALID_DELEGATE_TYPES = new Set<DelegateType>(["internal", "external"]);
const VALID_DELEGATION_TYPES = new Set<DelegationType>(["single", "group"]);

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const statusParam = searchParams.get("status");
  const portfolioParam = searchParams.get("portfolioStatus");
  const committeeParam = searchParams.get("committee");
  const delegateTypeParam = searchParams.get("delegateType");
  const delegationTypeParam = searchParams.get("delegationType");
  const q = searchParams.get("q") ?? undefined;

  const status =
    statusParam && VALID_PAYMENT_STATUSES.has(statusParam as PaymentStatus)
      ? (statusParam as PaymentStatus)
      : undefined;
  const portfolioStatus =
    portfolioParam &&
    VALID_PORTFOLIO_STATUSES.has(portfolioParam as PortfolioStatus)
      ? (portfolioParam as PortfolioStatus)
      : undefined;
  const committee =
    committeeParam && isCommitteeCode(committeeParam)
      ? committeeParam
      : undefined;
  const delegateType =
    delegateTypeParam &&
    VALID_DELEGATE_TYPES.has(delegateTypeParam as DelegateType)
      ? (delegateTypeParam as DelegateType)
      : undefined;
  const delegationType =
    delegationTypeParam &&
    VALID_DELEGATION_TYPES.has(delegationTypeParam as DelegationType)
      ? (delegationTypeParam as DelegationType)
      : undefined;

  try {
    const isUnfiltered =
      !status &&
      !portfolioStatus &&
      !committee &&
      !delegateType &&
      !delegationType &&
      !q?.trim();
    if (isUnfiltered) {
      const rows = await listParticipants();
      return NextResponse.json({
        participants: rows,
        stats: computeStatsFromRows(rows),
        emailConfig: getEmailConfigStatus(),
      });
    }

    const [rows, stats] = await Promise.all([
      listParticipants({
        status,
        portfolioStatus,
        committee,
        delegateType,
        delegationType,
        q,
      }),
      getDashboardStats(),
    ]);

    return NextResponse.json({
      participants: rows,
      stats,
      emailConfig: getEmailConfigStatus(),
    });
  } catch (err) {
    console.error("GET /api/participants failed:", err);
    return NextResponse.json(
      { error: "Failed to load participants" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = createParticipantSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: formatZodError(parsed.error) },
        { status: 400 }
      );
    }

    const db = getDb();
    const {
      name,
      email,
      phone,
      delegateType,
      delegationType,
      feeAmount,
      committee,
      paymentLink,
      notes,
      sendImmediately,
    } = parsed.data;

    const [created] = await db
      .insert(participants)
      .values({
        name,
        email: email.toLowerCase(),
        phone,
        delegateType,
        delegationType,
        feeAmount,
        committee,
        paymentLink,
        notes: notes?.trim() ? notes.trim() : null,
        paymentStatus: "draft",
        portfolioStatus: "none",
      })
      .returning();

    let emailResult: {
      ok: boolean;
      deliveryMode?: string;
      status?: string;
      error?: string;
    } | null = null;
    let finalParticipant = created;

    if (sendImmediately) {
      const sent = await sendEmailForParticipant(created.id, {
        participant: created,
      });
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

    return NextResponse.json(
      {
        participant: finalParticipant,
        emailResult,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/participants failed:", err);
    return NextResponse.json(
      { error: "Failed to create participant" },
      { status: 500 }
    );
  }
}
