import crypto from "crypto";
import { cache } from "react";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import type { Prisma, Role, SubscriptionPlan } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { computeDaysLeft, isSubscriptionExpired } from "@/lib/plans";

export const SESSION_COOKIE_NAME = "rosona_session";
export const LANG_COOKIE_NAME = "rosona_lang";
export const THEME_COOKIE_NAME = "rosona_theme";

const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function generateRawToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim() ?? "";
  return url.length > 0;
}

export type SessionUser = {
  id: string;
  restaurantId: string;
  isSuperAdmin: boolean;
  name: string;
  email: string | null;
  mobile: string | null;
  role: Role;
  staffPosition: "WAITER" | "CASHIER" | "KITCHEN" | null;
  mustChangePassword: boolean;
  language: "bn" | "en";
  theme: "light" | "dark";
  restaurantNameBn: string;
  restaurantNameEn: string;
  currencySymbol: string;
  restaurantPlan: SubscriptionPlan;
  monthlyPrice: number;
  restaurantLocked: boolean;
  restaurantLockedReason: string | null;
  restaurantBanned: boolean;
  subscriptionExpired: boolean;
  subscriptionEndsAt: string | null;
  daysLeft: number;
};

export async function createSession(userId: string): Promise<{ token: string; expiresAt: Date }> {
  const token = generateRawToken();
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  await prisma.session.create({
    data: {
      tokenHash,
      userId,
      expiresAt,
    },
  });

  return { token, expiresAt };
}

export async function setSessionCookie(token: string, expiresAt: Date): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function destroyCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken && isDatabaseConfigured()) {
    try {
      await prisma.session.deleteMany({
        where: { tokenHash: hashToken(rawToken) },
      });
    } catch {
      // Ignore DB failure while clearing cookie
    }
  }
  await clearSessionCookie();
}

// Deduplicated per request via React cache() so layout.tsx + page.tsx share 1 DB query.
// Also enforces banned, locked, and expired subscription checks on every single request.
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  if (!isDatabaseConfigured()) return null;

  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  try {
    const session = await prisma.session.findUnique({
      where: { tokenHash: hashToken(rawToken) },
      include: {
        user: {
          include: {
            restaurant: {
              select: {
                nameBn: true,
                nameEn: true,
                currencySymbol: true,
                plan: true,
                monthlyPrice: true,
                status: true,
                isLocked: true,
                lockedReason: true,
                subscriptionEndsAt: true,
              },
            },
          },
        },
      },
    });

    if (!session) return null;
    if (session.expiresAt <= new Date()) {
      await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
      return null;
    }

    const user = session.user;
    if (user.isBanned || user.deletedAt !== null) {
      await prisma.session.deleteMany({ where: { userId: user.id } }).catch(() => {});
      return null;
    }

    const isSuperAdmin = user.role === "SUPER_ADMIN";
    const rest = user.restaurant;

    if (!isSuperAdmin && !rest) {
      return null;
    }

    const expired = isSuperAdmin ? false : isSubscriptionExpired(rest?.subscriptionEndsAt);
    const daysLeft = isSuperAdmin ? 999 : computeDaysLeft(rest?.subscriptionEndsAt);

    return {
      id: user.id,
      restaurantId: user.restaurantId ?? "",
      isSuperAdmin,
      name: user.name,
      email: user.email,
      mobile: user.mobile,
      role: user.role,
      staffPosition: user.staffPosition,
      mustChangePassword: user.mustChangePassword,
      language: user.language,
      theme: user.theme,
      restaurantNameBn: rest?.nameBn ?? "রসনা ভোজ প্ল্যাটফর্ম",
      restaurantNameEn: rest?.nameEn ?? "Rosona Bhoj Platform",
      currencySymbol: rest?.currencySymbol ?? "৳",
      restaurantPlan: rest?.plan ?? "PRO",
      monthlyPrice: rest ? Number(rest.monthlyPrice) : 0,
      restaurantLocked: isSuperAdmin ? false : Boolean(rest?.isLocked || rest?.status === "LOCKED"),
      restaurantLockedReason: rest?.lockedReason ?? null,
      restaurantBanned: isSuperAdmin ? false : rest?.status === "BANNED",
      subscriptionExpired: expired,
      subscriptionEndsAt: rest?.subscriptionEndsAt ? rest.subscriptionEndsAt.toISOString() : null,
      daysLeft,
    };
  } catch {
    return null;
  }
});

export async function requireApiAuth(
  allowedRoles?: Role[],
  options?: { allowBlockedRestaurant?: boolean; allowMustChangePassword?: boolean }
): Promise<{ user: SessionUser; error?: never } | { user?: never; error: Response }> {
  if (!isDatabaseConfigured()) {
    return {
      error: Response.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 }),
    };
  }

  const user = await getSessionUser();
  if (!user) {
    return {
      error: Response.json({ error: "UNAUTHORIZED" }, { status: 401 }),
    };
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return {
      error: Response.json({ error: "FORBIDDEN" }, { status: 403 }),
    };
  }

  if (!options?.allowMustChangePassword && user.mustChangePassword) {
    return {
      error: Response.json({ error: "PASSWORD_CHANGE_REQUIRED" }, { status: 403 }),
    };
  }

  if (!user.isSuperAdmin && !options?.allowBlockedRestaurant) {
    if (user.restaurantBanned) {
      return {
        error: Response.json({ error: "RESTAURANT_BANNED" }, { status: 403 }),
      };
    }
    if (user.restaurantLocked) {
      return {
        error: Response.json({ error: "RESTAURANT_LOCKED" }, { status: 423 }),
      };
    }
    if (user.subscriptionExpired) {
      return {
        error: Response.json({ error: "SUBSCRIPTION_EXPIRED" }, { status: 402 }),
      };
    }
  }

  return { user };
}

export async function writeAuditLog(params: {
  restaurantId: string | null;
  actorId: string | null;
  actorName: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Prisma.InputJsonValue;
}): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        restaurantId: params.restaurantId,
        actorId: params.actorId,
        actorName: params.actorName,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        details: params.details,
      },
    });
  } catch {
    // Audit logging must not crash user action
  }
}
