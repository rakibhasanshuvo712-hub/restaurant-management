import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { AppShell } from "@/components/app-shell";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }
  if (user.mustChangePassword) {
    redirect("/change-password");
  }
  if (user.isSuperAdmin) {
    redirect("/super-admin");
  }
  if (user.restaurantBanned || user.restaurantLocked || user.subscriptionExpired) {
    redirect("/billing");
  }
  return <AppShell user={user}>{children}</AppShell>;
}
