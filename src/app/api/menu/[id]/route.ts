import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth, writeAuditLog } from "@/lib/auth";
import { menuItemUpdateSchema } from "@/lib/validation";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["ADMIN", "MANAGER"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = menuItemUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "VALIDATION_ERROR" }, { status: 400 });
  }

  const target = await prisma.menuItem.findFirst({
    where: {
      id,
      restaurantId: auth.user.restaurantId,
      isDeleted: false,
    },
  });
  if (!target) {
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  if (parsed.data.categoryId) {
    const cat = await prisma.category.findFirst({
      where: {
        id: parsed.data.categoryId,
        restaurantId: auth.user.restaurantId,
      },
    });
    if (!cat) {
      return Response.json({ error: "NOT_FOUND" }, { status: 404 });
    }
  }

  const oldPrice = Number(target.price);
  const updated = await prisma.menuItem.update({
    where: { id: target.id },
    data: {
      ...(parsed.data.categoryId !== undefined ? { categoryId: parsed.data.categoryId } : {}),
      ...(parsed.data.nameBn !== undefined ? { nameBn: parsed.data.nameBn } : {}),
      ...(parsed.data.nameEn !== undefined ? { nameEn: parsed.data.nameEn } : {}),
      ...(parsed.data.descriptionBn !== undefined
        ? { descriptionBn: parsed.data.descriptionBn }
        : {}),
      ...(parsed.data.descriptionEn !== undefined
        ? { descriptionEn: parsed.data.descriptionEn }
        : {}),
      ...(parsed.data.price !== undefined ? { price: parsed.data.price } : {}),
      ...(parsed.data.photoUrl !== undefined ? { photoUrl: parsed.data.photoUrl } : {}),
      ...(parsed.data.isAvailable !== undefined
        ? { isAvailable: parsed.data.isAvailable }
        : {}),
    },
    include: {
      category: { select: { id: true, nameBn: true, nameEn: true } },
    },
  });

  const newPrice = Number(updated.price);
  const priceChanged = oldPrice !== newPrice;

  await writeAuditLog({
    restaurantId: auth.user.restaurantId,
    actorId: auth.user.id,
    actorName: auth.user.name,
    action: priceChanged ? "MENU_PRICE_CHANGED" : "MENU_ITEM_UPDATED",
    entityType: "MENU_ITEM",
    entityId: updated.id,
    details: priceChanged
      ? { nameEn: updated.nameEn, oldPrice, newPrice }
      : { nameEn: updated.nameEn, isAvailable: updated.isAvailable },
  });

  return Response.json({ item: { ...updated, price: newPrice } });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["ADMIN", "MANAGER"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const target = await prisma.menuItem.findFirst({
    where: {
      id,
      restaurantId: auth.user.restaurantId,
      isDeleted: false,
    },
  });
  if (!target) {
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  await prisma.menuItem.update({
    where: { id: target.id },
    data: { isDeleted: true },
  });

  await writeAuditLog({
    restaurantId: auth.user.restaurantId,
    actorId: auth.user.id,
    actorName: auth.user.name,
    action: "MENU_ITEM_DELETED",
    entityType: "MENU_ITEM",
    entityId: target.id,
    details: { nameEn: target.nameEn },
  });

  return Response.json({ ok: true });
}
