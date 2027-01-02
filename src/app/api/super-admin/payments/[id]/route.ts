import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth, writeAuditLog } from "@/lib/auth";
import { superAdminReviewSchema } from "@/lib/validation";
import { SUBSCRIPTION_DAYS } from "@/lib/plans";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = superAdminReviewSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "VALIDATION_ERROR" }, { status: 400 });
  }

  const payment = await prisma.paymentRequest.findUnique({
    where: { id },
    include: { restaurant: true },
  });
  if (!payment) {
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }
  if (payment.status !== "PENDING") {
    return Response.json({ error: "ALREADY_REVIEWED" }, { status: 409 });
  }

  const now = new Date();

  if (parsed.data.action === "REJECT") {
    await prisma.paymentRequest.update({
      where: { id: payment.id },
      data: {
        status: "REJECTED",
        rejectNote: parsed.data.note,
        reviewedById: auth.user.id,
        reviewedByName: auth.user.name,
        reviewedAt: now,
      },
    });

    await writeAuditLog({
      restaurantId: payment.restaurantId,
      actorId: auth.user.id,
      actorName: auth.user.name,
      action: "PAYMENT_REJECTED",
      entityType: "PAYMENT_REQUEST",
      entityId: payment.id,
      details: {
        transactionId: payment.transactionId,
        amount: Number(payment.amount),
        note: parsed.data.note,
      },
    });

    return Response.json({ ok: true });
  }

  // Start new 30-day cycle from today (if expired) or extend from current expiry (if active)
  const baseDate =
    payment.restaurant.subscriptionEndsAt && payment.restaurant.subscriptionEndsAt > now
      ? payment.restaurant.subscriptionEndsAt
      : now;
  const newEndsAt = new Date(baseDate.getTime() + 1000 * 60 * 60 * 24 * SUBSCRIPTION_DAYS);

  await prisma.$transaction([
    prisma.paymentRequest.update({
      where: { id: payment.id },
      data: {
        status: "ACCEPTED",
        reviewedById: auth.user.id,
        reviewedByName: auth.user.name,
        reviewedAt: now,
      },
    }),
    prisma.restaurant.update({
      where: { id: payment.restaurantId },
      data: {
        status: "ACTIVE",
        isLocked: false,
        lockedReason: null,
        subscriptionStartsAt: payment.restaurant.subscriptionStartsAt ?? now,
        subscriptionEndsAt: newEndsAt,
      },
    }),
    prisma.subscription.create({
      data: {
        restaurantId: payment.restaurantId,
        plan: payment.plan,
        monthlyPrice: payment.amount,
        startsAt: now,
        endsAt: newEndsAt,
        paymentMethod: "BKASH",
        transactionId: payment.transactionId,
        note: parsed.data.note ?? `bKash ${payment.senderMobile}`,
        createdById: auth.user.id,
        createdByName: auth.user.name,
      },
    }),
  ]);

  await writeAuditLog({
    restaurantId: payment.restaurantId,
    actorId: auth.user.id,
    actorName: auth.user.name,
    action: "PAYMENT_ACCEPTED",
    entityType: "PAYMENT_REQUEST",
    entityId: payment.id,
    details: {
      transactionId: payment.transactionId,
      amount: Number(payment.amount),
      newEndsAt: newEndsAt.toISOString(),
    },
  });

  return Response.json({ ok: true, newEndsAt: newEndsAt.toISOString() });
}
