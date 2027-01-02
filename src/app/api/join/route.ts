import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { isDatabaseConfigured } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { joinRequestSchema } from "@/lib/validation";
import { SUBSCRIPTION_PLANS } from "@/lib/plans";

export async function POST(req: NextRequest) {
  if (!isDatabaseConfigured()) {
    return Response.json({ error: "DATABASE_NOT_CONFIGURED" }, { status: 503 });
  }

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    "local";
  const limit = checkRateLimit(`join:${ip}`, 6, 1000 * 60 * 15);
  if (!limit.allowed) {
    return Response.json({ error: "RATE_LIMITED" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = joinRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "VALIDATION_ERROR" }, { status: 400 });
  }

  const plan = SUBSCRIPTION_PLANS[parsed.data.plan];

  const request = await prisma.restaurantRequest.create({
    data: {
      ownerName: parsed.data.ownerName,
      restaurantName: parsed.data.restaurantName,
      mobile: parsed.data.mobile,
      address: parsed.data.address,
      plan: plan.key,
      monthlyPrice: plan.price,
      status: "PENDING",
    },
    select: {
      id: true,
      restaurantName: true,
      status: true,
      plan: true,
      monthlyPrice: true,
      createdAt: true,
    },
  });

  return Response.json(
    {
      request: {
        ...request,
        monthlyPrice: Number(request.monthlyPrice),
      },
    },
    { status: 201 }
  );
}
