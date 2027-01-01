import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth, writeAuditLog } from "@/lib/auth";
import { settingsUpdateSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const restaurant = await prisma.restaurant.findUnique({
    where: { id: auth.user.restaurantId },
  });
  if (!restaurant) {
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  return Response.json({
    settings: {
      ...restaurant,
      vatRate: Number(restaurant.vatRate),
    },
  });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth(["ADMIN"]);
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = settingsUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "VALIDATION_ERROR" }, { status: 400 });
  }

  const updated = await prisma.restaurant.update({
    where: { id: auth.user.restaurantId },
    data: {
      nameBn: parsed.data.nameBn,
      nameEn: parsed.data.nameEn,
      addressBn: parsed.data.addressBn,
      addressEn: parsed.data.addressEn,
      phone: parsed.data.phone,
      logoUrl: parsed.data.logoUrl,
      vatEnabled: parsed.data.vatEnabled,
      vatRate: parsed.data.vatRate,
      currencySymbol: parsed.data.currencySymbol,
      defaultLanguage: parsed.data.defaultLanguage,
      receiptFooterBn: parsed.data.receiptFooterBn,
      receiptFooterEn: parsed.data.receiptFooterEn,
    },
  });

  await writeAuditLog({
    restaurantId: auth.user.restaurantId,
    actorId: auth.user.id,
    actorName: auth.user.name,
    action: "SETTINGS_UPDATED",
    entityType: "RESTAURANT",
    entityId: updated.id,
  });

  return Response.json({
    settings: {
      ...updated,
      vatRate: Number(updated.vatRate),
    },
  });
}
