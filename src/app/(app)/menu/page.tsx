import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { MenuView } from "@/components/menu-view";

export default async function MenuPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return <MenuView role={user.role} currencySymbol={user.currencySymbol} />;
}
