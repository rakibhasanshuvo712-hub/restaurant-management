import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, hashToken, isDatabaseConfigured, writeAuditLog } from "@/lib/auth";
import { resetPasswordSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  if (!isDatabaseConfigured()) {
    return Response.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = resetPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "VALIDATION_ERROR" }, { status: 400 });
  }

  const tokenHash = hashToken(parsed.data.token);
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          restaurantId: true,
          name: true,
          isBanned: true,
          deletedAt: true,
        },
      },
    },
  });

  if (
    !record ||
    record.usedAt !== null ||
    record.expiresAt <= new Date() ||
    record.user.isBanned ||
    record.user.deletedAt !== null
  ) {
    return Response.json({ error: "INVALID_TOKEN" }, { status: 400 });
  }

  const passwordHash = await hashPassword(parsed.data.password);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash },
    }),
    prisma.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
    // Force re-login on all devices
    prisma.session.deleteMany({
      where: { userId: record.userId },
    }),
  ]);

  await writeAuditLog({
    restaurantId: record.user.restaurantId,
    actorId: record.user.id,
    actorName: record.user.name,
    action: "PASSWORD_RESET",
    entityType: "USER",
    entityId: record.user.id,
  });

  return Response.json({ ok: true });
}
