import { NextRequest } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import {
  createSession,
  isDatabaseConfigured,
  LANG_COOKIE_NAME,
  setSessionCookie,
  THEME_COOKIE_NAME,
  verifyPassword,
  writeAuditLog,
} from "@/lib/auth";
import { checkRateLimit, resetRateLimit } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validation";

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

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "VALIDATION_ERROR" }, { status: 400 });
  }

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    "local";
  const rateKey = `login:${ip}:${parsed.data.email}`;
  const limit = checkRateLimit(rateKey, 8, 1000 * 60 * 10);
  if (!limit.allowed) {
    return Response.json(
      { error: "RATE_LIMITED", retryAfterSec: limit.retryAfterSec },
      { status: 429 }
    );
  }

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: {
      id: true,
      restaurantId: true,
      name: true,
      email: true,
      passwordHash: true,
      role: true,
      staffPosition: true,
      isBanned: true,
      deletedAt: true,
      language: true,
      theme: true,
    },
  });

  if (!user || user.deletedAt !== null) {
    return Response.json({ error: "INVALID_CREDENTIALS" }, { status: 401 });
  }

  const valid = await verifyPassword(parsed.data.password, user.passwordHash);
  if (!valid) {
    return Response.json({ error: "INVALID_CREDENTIALS" }, { status: 401 });
  }

  if (user.isBanned) {
    return Response.json({ error: "ACCOUNT_BANNED" }, { status: 403 });
  }

  resetRateLimit(rateKey);

  const { token, expiresAt } = await createSession(user.id);
  await setSessionCookie(token, expiresAt);

  // Sync user's saved language and theme cookies
  const cookieStore = await cookies();
  cookieStore.set(LANG_COOKIE_NAME, user.language, {
    path: "/",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
  });
  cookieStore.set(THEME_COOKIE_NAME, user.theme, {
    path: "/",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
  });

  await writeAuditLog({
    restaurantId: user.restaurantId,
    actorId: user.id,
    actorName: user.name,
    action: "LOGIN",
    entityType: "USER",
    entityId: user.id,
  });

  return Response.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      staffPosition: user.staffPosition,
      language: user.language,
      theme: user.theme,
    },
  });
}
