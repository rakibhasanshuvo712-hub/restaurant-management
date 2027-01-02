import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, requireApiAuth, writeAuditLog } from "@/lib/auth";
import { userUpdateSchema } from "@/lib/validation";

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

  const parsed = userUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "VALIDATION_ERROR" }, { status: 400 });
  }

  const target = await prisma.user.findFirst({
    where: {
      id,
      restaurantId: auth.user.restaurantId,
      deletedAt: null,
      role: { not: "SUPER_ADMIN" },
    },
  });
  if (!target) {
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  if (target.id === auth.user.id && parsed.data.isBanned === true) {
    return Response.json({ error: "CANNOT_DELETE_SELF" }, { status: 400 });
  }

  // Manager can NEVER modify Admin or another Manager, and cannot reset passwords
  if (auth.user.role === "MANAGER") {
    if (target.role !== "STAFF") {
      return Response.json({ error: "CANNOT_MODIFY_ADMIN" }, { status: 403 });
    }
    if (parsed.data.role && parsed.data.role !== "STAFF") {
      return Response.json({ error: "MANAGER_ONLY_STAFF" }, { status: 403 });
    }
    if (parsed.data.resetPassword) {
      return Response.json({ error: "FORBIDDEN" }, { status: 403 });
    }
  }

  let newPasswordHash: string | undefined;
  if (parsed.data.resetPassword) {
    newPasswordHash = await hashPassword(parsed.data.resetPassword);
  }

  const nextBanned = parsed.data.isBanned;
  const updated = await prisma.user.update({
    where: { id: target.id },
    data: {
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.role !== undefined ? { role: parsed.data.role } : {}),
      ...(parsed.data.staffPosition !== undefined
        ? { staffPosition: parsed.data.staffPosition }
        : {}),
      ...(newPasswordHash
        ? { passwordHash: newPasswordHash, mustChangePassword: true }
        : {}),
      ...(nextBanned !== undefined
        ? {
            isBanned: nextBanned,
            bannedAt: nextBanned ? new Date() : null,
          }
        : {}),
    },
    select: {
      id: true,
      name: true,
      email: true,
      mobile: true,
      role: true,
      staffPosition: true,
      isBanned: true,
      bannedAt: true,
      mustChangePassword: true,
      createdAt: true,
    },
  });

  // Immediately revoke sessions if banned or password was reset
  if (nextBanned === true || newPasswordHash) {
    await prisma.session.deleteMany({ where: { userId: target.id } });
  }

  await writeAuditLog({
    restaurantId: auth.user.restaurantId,
    actorId: auth.user.id,
    actorName: auth.user.name,
    action: newPasswordHash
      ? "USER_PASSWORD_RESET"
      : nextBanned === true
        ? "USER_BANNED"
        : nextBanned === false
          ? "USER_UNBANNED"
          : "USER_UPDATED",
    entityType: "USER",
    entityId: updated.id,
    details: { name: updated.name, role: updated.role },
  });

  return Response.json({ user: updated });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["ADMIN"]);
  if (auth.error) return auth.error;

  const { id } = await context.params;
  if (id === auth.user.id) {
    return Response.json({ error: "CANNOT_DELETE_SELF" }, { status: 400 });
  }

  const target = await prisma.user.findFirst({
    where: {
      id,
      restaurantId: auth.user.restaurantId,
      deletedAt: null,
      role: { not: "SUPER_ADMIN" },
    },
  });
  if (!target) {
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: target.id },
      data: {
        deletedAt: new Date(),
        isBanned: true,
        bannedAt: new Date(),
      },
    }),
    prisma.session.deleteMany({ where: { userId: target.id } }),
  ]);

  await writeAuditLog({
    restaurantId: auth.user.restaurantId,
    actorId: auth.user.id,
    actorName: auth.user.name,
    action: "USER_DELETED",
    entityType: "USER",
    entityId: target.id,
    details: { name: target.name, mobile: target.mobile, email: target.email, role: target.role },
  });

  return Response.json({ ok: true });
}
