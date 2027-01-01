import { getSessionUser, isDatabaseConfigured } from "@/lib/auth";

export async function GET() {
  if (!isDatabaseConfigured()) {
    return Response.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }
  const user = await getSessionUser();
  if (!user) {
    return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }
  return Response.json({ user });
}
