import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth, writeAuditLog } from "@/lib/auth";
import { categoryUpdateSchema } from "@/lib/validation";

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

  const parsed = categoryUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "VALIDATION_ERROR" }, { status: 400 });
  }

  const target = await prisma.category.findFirst({
    where: { id, restaurantId: auth.user.restaurantId },
  });
  if (!target) {
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  const updated = await prisma.category.update({
    where: { id: target.id },
    data: parsed.data,
  });

  await writeAuditLog({
    restaurantId: auth.user.restaurantId,
    actorId: auth.user.id,
    actorName: auth.user.name,
    action: "CATEGORY_UPDATED",
    entityType: "CATEGORY",
    entityId: updated.id,
    details: { nameEn: updated.nameEn },
  });

  return Response.json({ category: updated });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["ADMIN", "MANAGER"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const target = await prisma.category.findFirst({
    where: { id, restaurantId: auth.user.restaurantId },
    include: {
      _count: {
        select: { items: { where: { isDeleted: false } } },
      },
    },
  });

  if (!target) {
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  if (target._count.items > 0) {
    return Response.json({ error: "CATEGORY_HAS_ITEMS" }, { status: 409 });
  }

  await prisma.category.delete({ where: { id: target.id } });

  await writeAuditLog({
    restaurantId: auth.user.restaurantId,
    actorId: auth.user.id,
    actorName: auth.user.name,
    action: "CATEGORY_DELETED",
    entityType: "CATEGORY",
    entityId: target.id,
    details: { nameEn: target.nameEn },
  });

  return Response.json({ ok: true });
}
