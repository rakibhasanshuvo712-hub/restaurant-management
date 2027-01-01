import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, requireApiAuth, writeAuditLog } from "@/lib/auth";
import { userCreateSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireApiAuth(["ADMIN", "MANAGER"]);
  if (auth.error) return auth.error;

  const users = await prisma.user.findMany({
    where: {
      restaurantId: auth.user.restaurantId,
      deletedAt: null,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      staffPosition: true,
      isBanned: true,
      bannedAt: true,
      createdAt: true,
    },
    orderBy: [{ role: "asc" }, { createdAt: "desc" }],
  });

  return Response.json({ users });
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

  const parsed = userCreateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "VALIDATION_ERROR" }, { status: 400 });
  }

  // Manager can only create STAFF accounts
  if (auth.user.role === "MANAGER" && parsed.data.role !== "STAFF") {
    return Response.json({ error: "MANAGER_ONLY_STAFF" }, { status: 403 });
  }

  const existing = await prisma.user.findUnique({
    where: { email: parsed.data.email },
  });
  if (existing) {
    return Response.json({ error: "EMAIL_EXISTS" }, { status: 409 });
  }

  const passwordHash = await hashPassword(parsed.data.password);

  const user = await prisma.user.create({
    data: {
      restaurantId: auth.user.restaurantId,
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash,
      role: parsed.data.role,
      staffPosition:
        parsed.data.role === "STAFF" ? parsed.data.staffPosition ?? "WAITER" : null,
      language: auth.user.language,
      theme: auth.user.theme,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      staffPosition: true,
      isBanned: true,
      bannedAt: true,
      createdAt: true,
    },
  });

  await writeAuditLog({
    restaurantId: auth.user.restaurantId,
    actorId: auth.user.id,
    actorName: auth.user.name,
    action: "USER_CREATED",
    entityType: "USER",
    entityId: user.id,
    details: { name: user.name, email: user.email, role: user.role },
  });

  return Response.json({ user }, { status: 201 });
}
