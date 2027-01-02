import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth, writeAuditLog } from "@/lib/auth";
import { paymentRequestSchema } from "@/lib/validation";
import { BKASH_PAYMENT_NUMBER, computeDaysLeft, isSubscriptionExpired } from "@/lib/plans";

export async function GET() {
  const auth = await requireApiAuth(["ADMIN", "MANAGER", "STAFF"], {
    allowBlockedRestaurant: true,
  });
  if (auth.error) return auth.error;

  const restaurant = await prisma.restaurant.findUnique({
    where: { id: auth.user.restaurantId },
    select: {
      id: true,
      nameBn: true,
      nameEn: true,
      plan: true,
      monthlyPrice: true,
      status: true,
      isLocked: true,
      lockedReason: true,
      subscriptionStartsAt: true,
      subscriptionEndsAt: true,
    },
  });

  if (!restaurant) {
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  const [paymentRequests, subscriptions] = await Promise.all([
    prisma.paymentRequest.findMany({
      where: { restaurantId: restaurant.id },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.subscription.findMany({
      where: { restaurantId: restaurant.id },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  return Response.json({
    bkashNumber: BKASH_PAYMENT_NUMBER,
    restaurant: {
      ...restaurant,
      monthlyPrice: Number(restaurant.monthlyPrice),
      isExpired: isSubscriptionExpired(restaurant.subscriptionEndsAt),
      daysLeft: computeDaysLeft(restaurant.subscriptionEndsAt),
      subscriptionStartsAt: restaurant.subscriptionStartsAt?.toISOString() ?? null,
      subscriptionEndsAt: restaurant.subscriptionEndsAt?.toISOString() ?? null,
    },
    paymentRequests: paymentRequests.map((p) => ({
      ...p,
      amount: Number(p.amount),
      createdAt: p.createdAt.toISOString(),
      reviewedAt: p.reviewedAt?.toISOString() ?? null,
    })),
    subscriptions: subscriptions.map((s) => ({
      ...s,
      monthlyPrice: Number(s.monthlyPrice),
      startsAt: s.startsAt.toISOString(),
      endsAt: s.endsAt.toISOString(),
      createdAt: s.createdAt.toISOString(),
    })),
  });
}

export async function POST(req: NextRequest) {
  // Submitting a payment request is allowed when locked or expired — NEVER unlocks automatically
  const auth = await requireApiAuth(["ADMIN"], {
    allowBlockedRestaurant: true,
  });
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = paymentRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "VALIDATION_ERROR" }, { status: 400 });
  }

  const restaurant = await prisma.restaurant.findUnique({
    where: { id: auth.user.restaurantId },
    select: { id: true, nameEn: true, plan: true, monthlyPrice: true },
  });
  if (!restaurant) {
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  const duplicate = await prisma.paymentRequest.findFirst({
    where: {
      transactionId: parsed.data.transactionId,
      status: { in: ["PENDING", "ACCEPTED"] },
    },
  });
  if (duplicate) {
    return Response.json({ error: "DUPLICATE_TRX_ID" }, { status: 409 });
  }

  const payment = await prisma.paymentRequest.create({
    data: {
      restaurantId: restaurant.id,
      amount: restaurant.monthlyPrice,
      bkashNumber: BKASH_PAYMENT_NUMBER,
      senderMobile: parsed.data.senderMobile,
      transactionId: parsed.data.transactionId,
      plan: restaurant.plan,
      status: "PENDING",
    },
  });

  await writeAuditLog({
    restaurantId: restaurant.id,
    actorId: auth.user.id,
    actorName: auth.user.name,
    action: "PAYMENT_REQUEST_SUBMITTED",
    entityType: "PAYMENT_REQUEST",
    entityId: payment.id,
    details: {
      amount: Number(payment.amount),
      transactionId: payment.transactionId,
      senderMobile: payment.senderMobile,
    },
  });

  return Response.json(
    {
      paymentRequest: {
        ...payment,
        amount: Number(payment.amount),
        createdAt: payment.createdAt.toISOString(),
      },
    },
    { status: 201 }
  );
}
