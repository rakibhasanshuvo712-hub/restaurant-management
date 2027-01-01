import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth, writeAuditLog } from "@/lib/auth";
import { ledgerUpdateSchema } from "@/lib/validation";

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

  const parsed = ledgerUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "VALIDATION_ERROR" }, { status: 400 });
  }

  const target = await prisma.ledgerEntry.findFirst({
    where: { id, restaurantId: auth.user.restaurantId },
  });
  if (!target) {
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  let nextDate: Date | undefined;
  if (parsed.data.date) {
    const [y, m, d] = parsed.data.date.split("-").map(Number);
    nextDate = new Date(Date.UTC(y, m - 1, d));
  }

  const updated = await prisma.ledgerEntry.update({
    where: { id: target.id },
    data: {
      ...(nextDate ? { date: nextDate } : {}),
      ...(parsed.data.note !== undefined ? { note: parsed.data.note } : {}),
      ...(parsed.data.amount !== undefined ? { amount: parsed.data.amount } : {}),
    },
  });

  await writeAuditLog({
    restaurantId: auth.user.restaurantId,
    actorId: auth.user.id,
    actorName: auth.user.name,
    action: "LEDGER_UPDATED",
    entityType: "LEDGER",
    entityId: updated.id,
    details: {
      type: updated.type,
      oldAmount: Number(target.amount),
      newAmount: Number(updated.amount),
      note: updated.note,
    },
  });

  return Response.json({
    entry: {
      id: updated.id,
      type: updated.type,
      date: updated.date.toISOString().slice(0, 10),
      note: updated.note,
      amount: Number(updated.amount),
      isManual: updated.isManual,
      createdByName: updated.createdByName,
      createdAt: updated.createdAt.toISOString(),
    },
  });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["ADMIN", "MANAGER"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const target = await prisma.ledgerEntry.findFirst({
    where: { id, restaurantId: auth.user.restaurantId },
  });
  if (!target) {
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  await prisma.ledgerEntry.delete({ where: { id: target.id } });

  await writeAuditLog({
    restaurantId: auth.user.restaurantId,
    actorId: auth.user.id,
    actorName: auth.user.name,
    action: "LEDGER_DELETED",
    entityType: "LEDGER",
    entityId: target.id,
    details: { type: target.type, amount: Number(target.amount), note: target.note },
  });

  return Response.json({ ok: true });
}
