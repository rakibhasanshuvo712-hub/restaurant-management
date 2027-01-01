import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth, writeAuditLog } from "@/lib/auth";
import { categoryCreateSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const categories = await prisma.category.findMany({
    where: { restaurantId: auth.user.restaurantId },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: {
      _count: {
        select: {
          items: { where: { isDeleted: false } },
        },
      },
    },
  });

  return Response.json({ categories });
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

  const parsed = categoryCreateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "VALIDATION_ERROR" }, { status: 400 });
  }

  const category = await prisma.category.create({
    data: {
      restaurantId: auth.user.restaurantId,
      nameBn: parsed.data.nameBn,
      nameEn: parsed.data.nameEn,
      sortOrder: parsed.data.sortOrder,
    },
  });

  await writeAuditLog({
    restaurantId: auth.user.restaurantId,
    actorId: auth.user.id,
    actorName: auth.user.name,
    action: "CATEGORY_CREATED",
    entityType: "CATEGORY",
    entityId: category.id,
    details: { nameEn: category.nameEn },
  });

  return Response.json({ category }, { status: 201 });
}
