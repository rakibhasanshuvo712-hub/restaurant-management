import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth, writeAuditLog } from "@/lib/auth";
import { tableUpdateSchema } from "@/lib/validation";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = tableUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "VALIDATION_ERROR" }, { status: 400 });
  }

  const target = await prisma.diningTable.findFirst({
    where: {
      id,
      restaurantId: auth.user.restaurantId,
      isDeleted: false,
    },
  });

  if (!target) {
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  // Staff can only update table status, never table metadata
  const isEditingMeta =
    parsed.data.number !== undefined ||
    parsed.data.labelBn !== undefined ||
    parsed.data.labelEn !== undefined ||
    parsed.data.capacity !== undefined;

  if (isEditingMeta && auth.user.role === "STAFF") {
    return Response.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  if (parsed.data.number !== undefined && parsed.data.number !== target.number) {
    const clash = await prisma.diningTable.findUnique({
      where: {
        restaurantId_number: {
          restaurantId: auth.user.restaurantId,
          number: parsed.data.number,
        },
      },
    });
    if (clash && !clash.isDeleted && clash.id !== target.id) {
      return Response.json({ error: "DUPLICATE_TABLE_NUMBER" }, { status: 409 });
    }
  }

  const updated = await prisma.diningTable.update({
    where: { id: target.id },
    data: {
      ...(parsed.data.number !== undefined ? { number: parsed.data.number } : {}),
      ...(parsed.data.labelBn !== undefined ? { labelBn: parsed.data.labelBn } : {}),
      ...(parsed.data.labelEn !== undefined ? { labelEn: parsed.data.labelEn } : {}),
      ...(parsed.data.capacity !== undefined ? { capacity: parsed.data.capacity } : {}),
      ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
    },
  });

  await writeAuditLog({
    restaurantId: auth.user.restaurantId,
    actorId: auth.user.id,
    actorName: auth.user.name,
    action: "TABLE_UPDATED",
    entityType: "TABLE",
    entityId: updated.id,
    details: { status: updated.status, number: updated.number },
  });

  return Response.json({ table: updated });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["ADMIN", "MANAGER"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const target = await prisma.diningTable.findFirst({
    where: {
      id,
      restaurantId: auth.user.restaurantId,
      isDeleted: false,
    },
  });

  if (!target) {
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  await prisma.diningTable.update({
    where: { id: target.id },
    data: { isDeleted: true },
  });

  await writeAuditLog({
    restaurantId: auth.user.restaurantId,
    actorId: auth.user.id,
    actorName: auth.user.name,
    action: "TABLE_DELETED",
    entityType: "TABLE",
    entityId: target.id,
    details: { number: target.number },
  });

  return Response.json({ ok: true });
}
