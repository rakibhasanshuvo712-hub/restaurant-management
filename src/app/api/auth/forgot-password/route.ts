import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateRawToken, hashToken, isDatabaseConfigured } from "@/lib/auth";
import { isResendConfigured, sendPasswordResetEmail } from "@/lib/email";
import { checkRateLimit } from "@/lib/rate-limit";
import { forgotPasswordSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  if (!isDatabaseConfigured()) {
    return Response.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }
  if (!isResendConfigured()) {
    return Response.json({ error: "EMAIL_NOT_CONFIGURED" }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "VALIDATION_ERROR" }, { status: 400 });
  }

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    "local";
  const limit = checkRateLimit(`forgot:${ip}`, 5, 1000 * 60 * 15);
  if (!limit.allowed) {
    return Response.json({ error: "RATE_LIMITED" }, { status: 429 });
  }

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: {
      id: true,
      name: true,
      email: true,
      isBanned: true,
      deletedAt: true,
      language: true,
    },
  });

  // Always return ok to avoid leaking which emails exist
  if (!user || !user.email || user.isBanned || user.deletedAt !== null) {
    return Response.json({ ok: true });
  }

  const rawToken = generateRawToken();
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60); // 1 hour

  await prisma.passwordResetToken.create({
    data: {
      tokenHash,
      userId: user.id,
      expiresAt,
    },
  });

  const appUrl =
    process.env.APP_URL?.trim().replace(/\/$/, "") ||
    req.nextUrl.origin;
  const resetUrl = `${appUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;

  await sendPasswordResetEmail({
    to: user.email,
    name: user.name,
    resetUrl,
    language: user.language,
  });

  return Response.json({ ok: true });
}
