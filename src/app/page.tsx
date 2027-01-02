import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";

export default async function HomePage() {
  const user = await getSessionUser();
  if (user) {
    if (user.mustChangePassword) redirect("/change-password");
    if (user.isSuperAdmin) redirect("/super-admin");
    if (user.restaurantBanned || user.restaurantLocked || user.subscriptionExpired) {
      redirect("/billing");
    }
    redirect("/dashboard");
  }
  redirect("/login");
}
