import crypto from "crypto";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, requireApiAuth, writeAuditLog } from "@/lib/auth";
import { superAdminReviewSchema } from "@/lib/validation";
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

  const parsed = superAdminReviewSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "VALIDATION_ERROR" }, { status: 400 });
  }

  const target = await prisma.restaurantRequest.findUnique({ where: { id } });
  if (!target) {
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }
  if (target.status !== "PENDING") {
    return Response.json({ error: "ALREADY_REVIEWED" }, { status: 409 });
  }

  if (parsed.data.action === "REJECT") {
    const updated = await prisma.restaurantRequest.update({
      where: { id: target.id },
      data: {
        status: "REJECTED",
        rejectNote: parsed.data.note,
        reviewedById: auth.user.id,
        reviewedByName: auth.user.name,
        reviewedAt: new Date(),
      },
    });

    await writeAuditLog({
      restaurantId: null,
      actorId: auth.user.id,
      actorName: auth.user.name,
      action: "JOIN_REQUEST_REJECTED",
      entityType: "RESTAURANT_REQUEST",
      entityId: updated.id,
      details: { restaurantName: target.restaurantName, note: parsed.data.note },
    });

    return Response.json({ ok: true, request: updated });
  }

  // Ensure owner mobile isn't already registered to another user
  const existingUser = await prisma.user.findUnique({
    where: { mobile: target.mobile },
  });
  if (existingUser) {
    return Response.json({ error: "MOBILE_EXISTS" }, { status: 409 });
  }

  const tempPassword =
    parsed.data.tempPassword ||
    `Rb${crypto.randomBytes(4).toString("hex")}`;
  const passwordHash = await hashPassword(tempPassword);

  const now = new Date();
  const endsAt = new Date(now.getTime() + 1000 * 60 * 60 * 24 * SUBSCRIPTION_DAYS);
  const planMeta = SUBSCRIPTION_PLANS[target.plan];

  const result = await prisma.$transaction(async (tx) => {
    const restaurant = await tx.restaurant.create({
      data: {
        nameBn: target.restaurantName,
        nameEn: target.restaurantName,
        ownerName: target.ownerName,
        ownerMobile: target.mobile,
        addressBn: target.address,
        addressEn: target.address,
        phone: target.mobile,
        plan: planMeta.key,
        monthlyPrice: planMeta.price,
        status: "ACTIVE",
        isLocked: false,
        subscriptionStartsAt: now,
        subscriptionEndsAt: endsAt,
        defaultLanguage: "bn",
        currencySymbol: "৳",
      },
    });

    const owner = await tx.user.create({
      data: {
        restaurantId: restaurant.id,
        name: target.ownerName,
        mobile: target.mobile,
        passwordHash,
        role: "ADMIN",
        mustChangePassword: true,
        language: "bn",
        theme: "light",
      },
      select: { id: true, name: true, mobile: true, role: true },
    });

    await tx.subscription.create({
      data: {
        restaurantId: restaurant.id,
        plan: planMeta.key,
        monthlyPrice: planMeta.price,
        startsAt: now,
        endsAt,
        paymentMethod: "MANUAL",
        note: "Initial 30-day activation",
        createdById: auth.user.id,
        createdByName: auth.user.name,
      },
    });

    await tx.restaurantRequest.update({
      where: { id: target.id },
      data: {
        status: "ACCEPTED",
        approvedRestaurantId: restaurant.id,
        reviewedById: auth.user.id,
        reviewedByName: auth.user.name,
        reviewedAt: now,
      },
    });

    return { restaurant, owner };
  });

  await writeAuditLog({
    restaurantId: result.restaurant.id,
    actorId: auth.user.id,
    actorName: auth.user.name,
    action: "JOIN_REQUEST_ACCEPTED",
    entityType: "RESTAURANT",
    entityId: result.restaurant.id,
    details: {
      restaurantName: result.restaurant.nameEn,
      ownerMobile: result.owner.mobile,
      plan: planMeta.key,
    },
  });

  // Temp password returned ONCE so Super Admin can hand it to the owner (must change on first login)
  return Response.json({
    ok: true,
    restaurantId: result.restaurant.id,
    ownerMobile: result.owner.mobile,
    tempPassword,
  });
}
