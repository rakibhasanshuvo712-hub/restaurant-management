import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth, writeAuditLog } from "@/lib/auth";
import { ledgerCreateSchema } from "@/lib/validation";

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getRangeBounds(range: string): { start: Date; end: Date } {
  const now = new Date();
  const end = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const start = new Date(end);

  if (range === "week") {
    start.setUTCDate(start.getUTCDate() - 6);
  } else if (range === "month") {
    start.setUTCDate(1);
  }
  return { start, end };
}

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(["ADMIN", "MANAGER"]);
  if (auth.error) return auth.error;

  const rangeParam = req.nextUrl.searchParams.get("range") || "today";
  const range = rangeParam === "week" || rangeParam === "month" ? rangeParam : "today";
  const { start, end } = getRangeBounds(range);

  const entries = await prisma.ledgerEntry.findMany({
    where: {
      restaurantId: auth.user.restaurantId,
      date: {
        gte: start,
        lte: end,
      },
    },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
  });

  let totalSales = 0;
  let totalExpenses = 0;
  const byDay = new Map<string, { date: string; sales: number; expenses: number }>();

  const serialized = entries.map((e) => {
    const amount = Number(e.amount);
    const dateStr = e.date.toISOString().slice(0, 10);
    const bucket = byDay.get(dateStr) ?? { date: dateStr, sales: 0, expenses: 0 };

    if (e.type === "SALE") {
      totalSales += amount;
      bucket.sales += amount;
    } else {
      totalExpenses += amount;
      bucket.expenses += amount;
    }
    byDay.set(dateStr, bucket);

    return {
      id: e.id,
      type: e.type,
      date: dateStr,
      note: e.note,
      amount,
      isManual: e.isManual,
      createdByName: e.createdByName,
      createdAt: e.createdAt.toISOString(),
    };
  });

  const series = Array.from(byDay.values()).sort((a, b) => a.date.localeCompare(b.date));

  const historyLogs = await prisma.auditLog.findMany({
    where: {
      restaurantId: auth.user.restaurantId,
      entityType: "LEDGER",
    },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      actorName: true,
      action: true,
      details: true,
      createdAt: true,
    },
  });

  return Response.json({
    range,
    entries: serialized,
    history: historyLogs.map((h) => ({
      id: h.id,
      actorName: h.actorName,
      action: h.action,
      details: h.details,
      createdAt: h.createdAt.toISOString(),
    })),
    summary: {
      totalSales: Math.round(totalSales * 100) / 100,
      totalExpenses: Math.round(totalExpenses * 100) / 100,
      profit: Math.round((totalSales - totalExpenses) * 100) / 100,
      entryCount: serialized.length,
      series,
    },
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

  const parsed = ledgerCreateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "VALIDATION_ERROR" }, { status: 400 });
  }

  const dateStr = parsed.data.date || getTodayDateString();
  const [y, m, d] = dateStr.split("-").map(Number);
  const entryDate = new Date(Date.UTC(y, m - 1, d));

  const created = await prisma.ledgerEntry.create({
    data: {
      restaurantId: auth.user.restaurantId,
      type: parsed.data.type,
      date: entryDate,
      note: parsed.data.note,
      amount: parsed.data.amount,
      isManual: true,
      createdById: auth.user.id,
      createdByName: auth.user.name,
    },
  });

  await writeAuditLog({
    restaurantId: auth.user.restaurantId,
    actorId: auth.user.id,
    actorName: auth.user.name,
    action: created.type === "SALE" ? "LEDGER_SALE_ADDED" : "LEDGER_EXPENSE_ADDED",
    entityType: "LEDGER",
    entityId: created.id,
    details: { amount: Number(created.amount), date: dateStr, note: created.note },
  });

  return Response.json(
    {
      entry: {
        id: created.id,
        type: created.type,
        date: dateStr,
        note: created.note,
        amount: Number(created.amount),
        isManual: created.isManual,
        createdByName: created.createdByName,
        createdAt: created.createdAt.toISOString(),
      },
    },
    { status: 201 }
  );
}
