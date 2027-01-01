import crypto from "crypto";
import { cache } from "react";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import type { Prisma, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";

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
  name: string;
  email: string;
  role: Role;
  staffPosition: "WAITER" | "CASHIER" | "KITCHEN" | null;
  language: "bn" | "en";
  theme: "light" | "dark";
  restaurantNameBn: string;
  restaurantNameEn: string;
  currencySymbol: string;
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

    return {
      id: user.id,
      restaurantId: user.restaurantId,
      name: user.name,
      email: user.email,
      role: user.role,
      staffPosition: user.staffPosition,
      language: user.language,
      theme: user.theme,
      restaurantNameBn: user.restaurant.nameBn,
      restaurantNameEn: user.restaurant.nameEn,
      currencySymbol: user.restaurant.currencySymbol,
    };
  } catch {
    return null;
  }
});

export async function requireApiAuth(
  allowedRoles?: Role[]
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

  return { user };
}

export async function writeAuditLog(params: {
  restaurantId: string;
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
