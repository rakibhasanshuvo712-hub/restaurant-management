import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth, writeAuditLog } from "@/lib/auth";
import { menuItemCreateSchema } from "@/lib/validation";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const categoryId = req.nextUrl.searchParams.get("categoryId")?.trim() || "";
  const search = req.nextUrl.searchParams.get("q")?.trim() || "";
  const availability = req.nextUrl.searchParams.get("availability")?.trim() || "";

  const items = await prisma.menuItem.findMany({
    where: {
      restaurantId: auth.user.restaurantId,
      isDeleted: false,
      ...(categoryId ? { categoryId } : {}),
      ...(availability === "available"
        ? { isAvailable: true }
        : availability === "sold_out"
          ? { isAvailable: false }
          : {}),
      ...(search
        ? {
            OR: [
              { nameBn: { contains: search, mode: "insensitive" } },
              { nameEn: { contains: search, mode: "insensitive" } },
              { descriptionBn: { contains: search, mode: "insensitive" } },
              { descriptionEn: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: {
      category: {
        select: { id: true, nameBn: true, nameEn: true },
      },
    },
    orderBy: [{ category: { sortOrder: "asc" } }, { nameEn: "asc" }],
  });

  return Response.json({
    items: items.map((item) => ({
      ...item,
      price: Number(item.price),
    })),
  });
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

  const parsed = menuItemCreateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "VALIDATION_ERROR" }, { status: 400 });
  }

  const category = await prisma.category.findFirst({
    where: {
      id: parsed.data.categoryId,
      restaurantId: auth.user.restaurantId,
    },
  });
  if (!category) {
    return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  const item = await prisma.menuItem.create({
    data: {
      restaurantId: auth.user.restaurantId,
      categoryId: parsed.data.categoryId,
      nameBn: parsed.data.nameBn,
      nameEn: parsed.data.nameEn,
      descriptionBn: parsed.data.descriptionBn,
      descriptionEn: parsed.data.descriptionEn,
      price: parsed.data.price,
      photoUrl: parsed.data.photoUrl,
      isAvailable: parsed.data.isAvailable,
    },
    include: {
      category: { select: { id: true, nameBn: true, nameEn: true } },
    },
  });

  await writeAuditLog({
    restaurantId: auth.user.restaurantId,
    actorId: auth.user.id,
    actorName: auth.user.name,
    action: "MENU_ITEM_CREATED",
    entityType: "MENU_ITEM",
    entityId: item.id,
    details: { nameEn: item.nameEn, price: Number(item.price) },
  });

  return Response.json(
    { item: { ...item, price: Number(item.price) } },
    { status: 201 }
  );
}
