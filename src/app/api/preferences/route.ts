import { NextRequest } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { getSessionUser, LANG_COOKIE_NAME, THEME_COOKIE_NAME } from "@/lib/auth";
import { preferencesSchema } from "@/lib/validation";

export async function PATCH(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = preferencesSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "VALIDATION_ERROR" }, { status: 400 });
  }

  const cookieStore = await cookies();
  if (parsed.data.language) {
    cookieStore.set(LANG_COOKIE_NAME, parsed.data.language, {
      path: "/",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  if (parsed.data.theme) {
    cookieStore.set(THEME_COOKIE_NAME, parsed.data.theme, {
      path: "/",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 365,
    });
  }

  const user = await getSessionUser();
  if (user) {
    try {
      await prisma.user.update({
        where: { id: user.id },
        data: {
          ...(parsed.data.language ? { language: parsed.data.language } : {}),
          ...(parsed.data.theme ? { theme: parsed.data.theme } : {}),
        },
      });
    } catch {
      // Cookie already persisted; avoid 500 on transient DB error
    }
  }

  return Response.json({ ok: true });
}
