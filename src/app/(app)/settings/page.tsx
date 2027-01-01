import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SettingsView } from "@/components/settings-view";

export default async function SettingsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/dashboard");

  const restaurant = await prisma.restaurant.findUnique({
    where: { id: user.restaurantId },
  });
  if (!restaurant) redirect("/dashboard");

  return (
    <SettingsView
      initial={{
        nameBn: restaurant.nameBn,
        nameEn: restaurant.nameEn,
        addressBn: restaurant.addressBn ?? "",
        addressEn: restaurant.addressEn ?? "",
        phone: restaurant.phone ?? "",
        logoUrl: restaurant.logoUrl ?? "",
        vatEnabled: restaurant.vatEnabled,
        vatRate: Number(restaurant.vatRate),
        currencySymbol: restaurant.currencySymbol,
        defaultLanguage: restaurant.defaultLanguage,
        receiptFooterBn: restaurant.receiptFooterBn ?? "",
        receiptFooterEn: restaurant.receiptFooterEn ?? "",
      }}
    />
  );
}
