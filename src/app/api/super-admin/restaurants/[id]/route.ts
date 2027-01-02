import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, requireApiAuth, writeAuditLog } from "@/lib/auth";
import { superAdminRestaurantActionSchema } from "@/lib/validation";
import { SUBSCRIPTION_DAYS, SUBSCRIPTION_PLANS } from "@/lib/plans";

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

  const parsed = superAdminRestaurantActionSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "VALIDATION_ERROR" }, { status: 400 });
  }

  const restaurant = await prisma.restaurant.findUnique({
    where: { id },
    include: {
      users: {
        where: { role: "ADMIN", deletedAt: null },
        take: 1,
      },
    },
  });
  if (!restaurant) {
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  const owner = restaurant.users[0] ?? null;
  const now = new Date();
  const { action, reason, plan, newPassword, paymentMethod } = parsed.data;

  if (action === "LOCK") {
    await prisma.$transaction([
      prisma.restaurant.update({
        where: { id: restaurant.id },
        data: { isLocked: true, status: "LOCKED", lockedReason: reason ?? null },
      }),
    ]);
    await writeAuditLog({
      restaurantId: restaurant.id,
      actorId: auth.user.id,
      actorName: auth.user.name,
      action: "RESTAURANT_LOCKED",
      entityType: "RESTAURANT",
      entityId: restaurant.id,
      details: { name: restaurant.nameEn, reason },
    });
    return Response.json({ ok: true });
  }

  if (action === "UNLOCK") {
    await prisma.restaurant.update({
      where: { id: restaurant.id },
      data: { isLocked: false, status: "ACTIVE", lockedReason: null },
    });
    await writeAuditLog({
      restaurantId: restaurant.id,
      actorId: auth.user.id,
      actorName: auth.user.name,
      action: "RESTAURANT_UNLOCKED",
      entityType: "RESTAURANT",
      entityId: restaurant.id,
      details: { name: restaurant.nameEn },
    });
    return Response.json({ ok: true });
  }

  if (action === "BAN_OWNER") {
    await prisma.$transaction([
      prisma.restaurant.update({
        where: { id: restaurant.id },
        data: { status: "BANNED", isLocked: true, lockedReason: reason ?? null },
      }),
      ...(owner
        ? [
            prisma.user.update({
              where: { id: owner.id },
              data: { isBanned: true, bannedAt: now },
            }),
            prisma.session.deleteMany({ where: { userId: owner.id } }),
          ]
        : []),
    ]);
    await writeAuditLog({
      restaurantId: restaurant.id,
      actorId: auth.user.id,
      actorName: auth.user.name,
      action: "OWNER_BANNED",
      entityType: "RESTAURANT",
      entityId: restaurant.id,
      details: { ownerName: owner?.name, reason },
    });
    return Response.json({ ok: true });
  }

  if (action === "UNBAN_OWNER") {
    await prisma.$transaction([
      prisma.restaurant.update({
        where: { id: restaurant.id },
        data: { status: "ACTIVE", isLocked: false, lockedReason: null },
      }),
      ...(owner
        ? [
            prisma.user.update({
              where: { id: owner.id },
              data: { isBanned: false, bannedAt: null },
            }),
          ]
        : []),
    ]);
    await writeAuditLog({
      restaurantId: restaurant.id,
      actorId: auth.user.id,
      actorName: auth.user.name,
      action: "OWNER_UNBANNED",
      entityType: "RESTAURANT",
      entityId: restaurant.id,
      details: { ownerName: owner?.name },
    });
    return Response.json({ ok: true });
  }

  if (action === "EXTEND_30") {
    const baseDate =
      restaurant.subscriptionEndsAt && restaurant.subscriptionEndsAt > now
        ? restaurant.subscriptionEndsAt
        : now;
    const newEndsAt = new Date(baseDate.getTime() + 1000 * 60 * 60 * 24 * SUBSCRIPTION_DAYS);

    await prisma.$transaction([
      prisma.restaurant.update({
        where: { id: restaurant.id },
        data: {
          status: "ACTIVE",
          isLocked: false,
          lockedReason: null,
          subscriptionStartsAt: restaurant.subscriptionStartsAt ?? now,
          subscriptionEndsAt: newEndsAt,
        },
      }),
      prisma.subscription.create({
        data: {
          restaurantId: restaurant.id,
          plan: restaurant.plan,
          monthlyPrice: restaurant.monthlyPrice,
          startsAt: now,
          endsAt: newEndsAt,
          paymentMethod: paymentMethod ?? "MANUAL",
          note: reason ?? "Extended 30 days by Super Admin",
          createdById: auth.user.id,
          createdByName: auth.user.name,
        },
      }),
    ]);

    await writeAuditLog({
      restaurantId: restaurant.id,
      actorId: auth.user.id,
      actorName: auth.user.name,
      action: "SUBSCRIPTION_EXTENDED_30",
      entityType: "RESTAURANT",
      entityId: restaurant.id,
      details: { newEndsAt: newEndsAt.toISOString(), reason },
    });
    return Response.json({ ok: true, newEndsAt: newEndsAt.toISOString() });
  }

  if (action === "CHANGE_PLAN") {
    if (!plan) return Response.json({ error: "VALIDATION_ERROR" }, { status: 400 });
    const meta = SUBSCRIPTION_PLANS[plan];
    await prisma.restaurant.update({
      where: { id: restaurant.id },
      data: { plan: meta.key, monthlyPrice: meta.price },
    });
    await writeAuditLog({
      restaurantId: restaurant.id,
      actorId: auth.user.id,
      actorName: auth.user.name,
      action: "PLAN_CHANGED",
      entityType: "RESTAURANT",
      entityId: restaurant.id,
      details: { oldPlan: restaurant.plan, newPlan: meta.key, monthlyPrice: meta.price },
    });
    return Response.json({ ok: true });
  }

  if (action === "RESET_OWNER_PASSWORD") {
    if (!owner) return Response.json({ error: "NOT_FOUND" }, { status: 404 });
    if (!newPassword) return Response.json({ error: "VALIDATION_ERROR" }, { status: 400 });
    const passwordHash = await hashPassword(newPassword);
    await prisma.$transaction([
      prisma.user.update({
        where: { id: owner.id },
        data: { passwordHash, mustChangePassword: true },
      }),
      prisma.session.deleteMany({ where: { userId: owner.id } }),
    ]);
    await writeAuditLog({
      restaurantId: restaurant.id,
      actorId: auth.user.id,
      actorName: auth.user.name,
      action: "OWNER_PASSWORD_RESET",
      entityType: "USER",
      entityId: owner.id,
      details: { ownerName: owner.name },
    });
    return Response.json({ ok: true });
  }

  return Response.json({ error: "VALIDATION_ERROR" }, { status: 400 });
}
