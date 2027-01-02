import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { computeDaysLeft, isSubscriptionExpired } from "@/lib/plans";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(["SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const q = req.nextUrl.searchParams.get("q")?.trim().toLowerCase() ?? "";

  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1));

  const [restaurants, joinRequests, paymentRequests, subscriptionsThisMonth, auditLogs] =
    await Promise.all([
      prisma.restaurant.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          users: {
            where: { role: "ADMIN", deletedAt: null },
            select: {
              id: true,
              name: true,
              email: true,
              mobile: true,
              isBanned: true,
            },
            take: 1,
          },
          subscriptions: {
            orderBy: { createdAt: "desc" },
            take: 10,
          },
          _count: {
            select: { users: { where: { deletedAt: null } } },
          },
        },
      }),
      prisma.restaurantRequest.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      prisma.paymentRequest.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        include: {
          restaurant: {
            select: { id: true, nameBn: true, nameEn: true, ownerMobile: true },
          },
        },
      }),
      prisma.subscription.findMany({
        where: { createdAt: { gte: monthStart } },
        select: { monthlyPrice: true },
      }),
      prisma.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        select: {
          id: true,
          actorName: true,
          action: true,
          entityType: true,
          details: true,
          createdAt: true,
        },
      }),
    ]);

  const enrichedRestaurants = restaurants.map((r) => {
    const owner = r.users[0] ?? null;
    const isExpired = isSubscriptionExpired(r.subscriptionEndsAt);
    const daysLeft = computeDaysLeft(r.subscriptionEndsAt);
    let displayStatus: "ACTIVE" | "EXPIRED" | "LOCKED" | "BANNED" = "ACTIVE";
    if (r.status === "BANNED" || owner?.isBanned) displayStatus = "BANNED";
    else if (r.isLocked || r.status === "LOCKED") displayStatus = "LOCKED";
    else if (isExpired) displayStatus = "EXPIRED";

    return {
      id: r.id,
      nameBn: r.nameBn,
      nameEn: r.nameEn,
      ownerName: r.ownerName ?? owner?.name ?? "",
      ownerMobile: r.ownerMobile ?? owner?.mobile ?? "",
      ownerEmail: owner?.email ?? null,
      ownerId: owner?.id ?? null,
      ownerBanned: owner?.isBanned ?? false,
      plan: r.plan,
      monthlyPrice: Number(r.monthlyPrice),
      status: r.status,
      isLocked: r.isLocked,
      lockedReason: r.lockedReason,
      isExpired,
      daysLeft,
      displayStatus,
      userCount: r._count.users,
      subscriptionStartsAt: r.subscriptionStartsAt?.toISOString() ?? null,
      subscriptionEndsAt: r.subscriptionEndsAt?.toISOString() ?? null,
      subscriptions: r.subscriptions.map((s) => ({
        id: s.id,
        plan: s.plan,
        monthlyPrice: Number(s.monthlyPrice),
        paymentMethod: s.paymentMethod,
        transactionId: s.transactionId,
        note: s.note,
        startsAt: s.startsAt.toISOString(),
        endsAt: s.endsAt.toISOString(),
        createdByName: s.createdByName,
        createdAt: s.createdAt.toISOString(),
      })),
    };
  });

  const filteredRestaurants = q
    ? enrichedRestaurants.filter(
        (r) =>
          r.nameBn.toLowerCase().includes(q) ||
          r.nameEn.toLowerCase().includes(q) ||
          r.ownerName.toLowerCase().includes(q) ||
          r.ownerMobile.toLowerCase().includes(q)
      )
    : enrichedRestaurants;

  const expiredRestaurants = enrichedRestaurants.filter((r) => r.isExpired);
  const collectedThisMonth = subscriptionsThisMonth.reduce(
    (sum, s) => sum + Number(s.monthlyPrice),
    0
  );

  return Response.json({
    stats: {
      totalRestaurants: enrichedRestaurants.length,
      activeRestaurants: enrichedRestaurants.filter((r) => r.displayStatus === "ACTIVE").length,
      expiredRestaurants: expiredRestaurants.length,
      pendingJoinRequests: joinRequests.filter((j) => j.status === "PENDING").length,
      pendingPaymentRequests: paymentRequests.filter((p) => p.status === "PENDING").length,
      collectedThisMonth: Math.round(collectedThisMonth * 100) / 100,
    },
    restaurants: filteredRestaurants,
    expiredList: expiredRestaurants,
    joinRequests: joinRequests.map((j) => ({
      ...j,
      monthlyPrice: Number(j.monthlyPrice),
      createdAt: j.createdAt.toISOString(),
      reviewedAt: j.reviewedAt?.toISOString() ?? null,
    })),
    paymentRequests: paymentRequests.map((p) => ({
      ...p,
      amount: Number(p.amount),
      createdAt: p.createdAt.toISOString(),
      reviewedAt: p.reviewedAt?.toISOString() ?? null,
    })),
    auditLogs: auditLogs.map((a) => ({
      ...a,
      createdAt: a.createdAt.toISOString(),
    })),
  });
}
