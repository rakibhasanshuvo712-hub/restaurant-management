import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth, writeAuditLog } from "@/lib/auth";
import { tableCreateSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const tables = await prisma.diningTable.findMany({
    where: {
      restaurantId: auth.user.restaurantId,
      isDeleted: false,
    },
    orderBy: { number: "asc" },
  });

  return Response.json({ tables });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(["ADMIN", "MANAGER"]);
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = tableCreateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "VALIDATION_ERROR" }, { status: 400 });
  }

  const existing = await prisma.diningTable.findUnique({
    where: {
      restaurantId_number: {
        restaurantId: auth.user.restaurantId,
        number: parsed.data.number,
      },
    },
  });

  if (existing && !existing.isDeleted) {
    return Response.json({ error: "DUPLICATE_TABLE_NUMBER" }, { status: 409 });
  }

  const table = existing
    ? await prisma.diningTable.update({
        where: { id: existing.id },
        data: {
          labelBn: parsed.data.labelBn,
          labelEn: parsed.data.labelEn,
          capacity: parsed.data.capacity,
          status: parsed.data.status ?? "FREE",
          isDeleted: false,
        },
      })
    : await prisma.diningTable.create({
        data: {
          restaurantId: auth.user.restaurantId,
          number: parsed.data.number,
          labelBn: parsed.data.labelBn,
          labelEn: parsed.data.labelEn,
          capacity: parsed.data.capacity,
          status: parsed.data.status ?? "FREE",
        },
      });

  await writeAuditLog({
    restaurantId: auth.user.restaurantId,
    actorId: auth.user.id,
    actorName: auth.user.name,
    action: "TABLE_CREATED",
    entityType: "TABLE",
    entityId: table.id,
    details: { number: table.number, capacity: table.capacity },
  });

  return Response.json({ table }, { status: 201 });
}
