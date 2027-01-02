import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  hashPassword,
  requireApiAuth,
  verifyPassword,
  writeAuditLog,
} from "@/lib/auth";
import { changePasswordSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(undefined, {
    allowBlockedRestaurant: true,
    allowMustChangePassword: true,
  });
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = changePasswordSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "VALIDATION_ERROR" }, { status: 400 });
  }

  const record = await prisma.user.findUnique({
    where: { id: auth.user.id },
    select: { id: true, passwordHash: true, mustChangePassword: true },
  });
  if (!record) {
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  if (!record.mustChangePassword) {
    if (!parsed.data.currentPassword) {
      return Response.json({ error: "CURRENT_PASSWORD_REQUIRED" }, { status: 400 });
    }
    const ok = await verifyPassword(parsed.data.currentPassword, record.passwordHash);
    if (!ok) {
      return Response.json({ error: "INVALID_CREDENTIALS" }, { status: 401 });
    }
  }

  const passwordHash = await hashPassword(parsed.data.newPassword);
  await prisma.user.update({
    where: { id: auth.user.id },
    data: {
      passwordHash,
      mustChangePassword: false,
    },
  });

  await writeAuditLog({
    restaurantId: auth.user.restaurantId || null,
    actorId: auth.user.id,
    actorName: auth.user.name,
    action: "PASSWORD_CHANGED",
    entityType: "USER",
    entityId: auth.user.id,
  });

  return Response.json({
    ok: true,
    redirectTo: auth.user.isSuperAdmin
      ? "/super-admin"
      : auth.user.restaurantLocked || auth.user.subscriptionExpired
        ? "/billing"
        : "/dashboard",
  });
}
