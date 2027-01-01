import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DashboardView } from "@/components/dashboard-view";

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const [tables, menuItems, userCount, recentLogs] = await Promise.all([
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
  ]);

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
  };

  return <DashboardView user={user} stats={stats} />;
}
