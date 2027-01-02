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
import { isSubscriptionExpired, normalizeMobile } from "@/lib/plans";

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

  const rawIdentifier = (parsed.data.identifier ?? parsed.data.email ?? "").trim();
  const isEmail = rawIdentifier.includes("@");
  const normalizedEmail = rawIdentifier.toLowerCase();
  const normalizedMobile = normalizeMobile(rawIdentifier);

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    "local";
  const rateKey = `login:${ip}:${isEmail ? normalizedEmail : normalizedMobile}`;
  const limit = checkRateLimit(rateKey, 10, 1000 * 60 * 10);
  if (!limit.allowed) {
    return Response.json(
      { error: "RATE_LIMITED", retryAfterSec: limit.retryAfterSec },
      { status: 429 }
    );
  }

  const user = await prisma.user.findFirst({
    where: isEmail
      ? { email: normalizedEmail }
      : {
          OR: [{ mobile: normalizedMobile }, { mobile: rawIdentifier }],
        },
    select: {
      id: true,
      restaurantId: true,
      name: true,
      email: true,
      mobile: true,
      passwordHash: true,
      role: true,
      staffPosition: true,
      isBanned: true,
      deletedAt: true,
      mustChangePassword: true,
      language: true,
      theme: true,
      restaurant: {
        select: {
          status: true,
          isLocked: true,
          subscriptionEndsAt: true,
        },
      },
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

  if (user.role !== "SUPER_ADMIN" && user.restaurant?.status === "BANNED") {
    return Response.json({ error: "ACCOUNT_BANNED" }, { status: 403 });
  }

  resetRateLimit(rateKey);

  const { token, expiresAt } = await createSession(user.id);
  await setSessionCookie(token, expiresAt);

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

  const isExpired =
    user.role !== "SUPER_ADMIN" && isSubscriptionExpired(user.restaurant?.subscriptionEndsAt);
  const isLocked =
    user.role !== "SUPER_ADMIN" &&
    Boolean(user.restaurant?.isLocked || user.restaurant?.status === "LOCKED");

  let redirectTo = "/dashboard";
  if (user.mustChangePassword) redirectTo = "/change-password";
  else if (user.role === "SUPER_ADMIN") redirectTo = "/super-admin";
  else if (isLocked || isExpired) redirectTo = "/billing";

  return Response.json({
    redirectTo,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      mobile: user.mobile,
      role: user.role,
      staffPosition: user.staffPosition,
      mustChangePassword: user.mustChangePassword,
      language: user.language,
      theme: user.theme,
    },
  });
}
