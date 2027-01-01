import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DashboardView } from "@/components/dashboard-view";

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const now = new Date();
  const end7d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const start7d = new Date(end7d);
  start7d.setUTCDate(start7d.getUTCDate() - 6);

  const [tables, menuItems, userCount, recentLogs, ledgerRows] = await Promise.all([
    prisma.diningTable.findMany({
      where: { restaurantId: user.restaurantId, isDeleted: false },
      select: { status: true },
    }),
    prisma.menuItem.findMany({
      where: { restaurantId: user.restaurantId, isDeleted: false },
      select: { isAvailable: true },
    }),
    user.role === "ADMIN" || user.role === "MANAGER"
      ? prisma.user.count({
          where: { restaurantId: user.restaurantId, deletedAt: null },
        })
      : Promise.resolve(null),
    user.role === "ADMIN"
      ? prisma.auditLog.findMany({
          where: { restaurantId: user.restaurantId },
          orderBy: { createdAt: "desc" },
          take: 6,
          select: { id: true, actorName: true, action: true, createdAt: true },
        })
      : Promise.resolve([]),
    user.role === "ADMIN"
      ? prisma.ledgerEntry.findMany({
          where: {
            restaurantId: user.restaurantId,
            date: { gte: start7d, lte: end7d },
          },
          select: { type: true, date: true, amount: true },
        })
      : Promise.resolve([]),
  ]);

  const seriesMap = new Map<string, { date: string; sales: number; expenses: number }>();
  for (let i = 0; i < 7; i++) {
    const d = new Date(start7d);
    d.setUTCDate(start7d.getUTCDate() + i);
    const key = d.toISOString().slice(0, 10);
    seriesMap.set(key, { date: key, sales: 0, expenses: 0 });
  }
  let sales7d = 0;
  let expenses7d = 0;
  for (const row of ledgerRows) {
    const key = row.date.toISOString().slice(0, 10);
    const amt = Number(row.amount);
    const bucket = seriesMap.get(key) ?? { date: key, sales: 0, expenses: 0 };
    if (row.type === "SALE") {
      sales7d += amt;
      bucket.sales += amt;
    } else {
      expenses7d += amt;
      bucket.expenses += amt;
    }
    seriesMap.set(key, bucket);
  }

  const stats = {
    totalTables: tables.length,
    freeTables: tables.filter((t) => t.status === "FREE").length,
    occupiedTables: tables.filter((t) => t.status === "OCCUPIED").length,
    billPendingTables: tables.filter((t) => t.status === "BILL_PENDING").length,
    totalMenuItems: menuItems.length,
    availableItems: menuItems.filter((m) => m.isAvailable).length,
    soldOutItems: menuItems.filter((m) => !m.isAvailable).length,
    totalUsers: userCount,
    recentLogs: recentLogs.map((l) => ({
      ...l,
      createdAt: l.createdAt.toISOString(),
    })),
    adminChart:
      user.role === "ADMIN"
        ? {
            sales7d: Math.round(sales7d * 100) / 100,
            expenses7d: Math.round(expenses7d * 100) / 100,
            profit7d: Math.round((sales7d - expenses7d) * 100) / 100,
            series: Array.from(seriesMap.values()),
          }
        : null,
  };

  return <DashboardView user={user} stats={stats} />;
}
