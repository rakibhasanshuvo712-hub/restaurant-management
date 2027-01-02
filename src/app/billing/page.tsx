import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { BillingView } from "@/components/billing-view";

export default async function BillingPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.isSuperAdmin) redirect("/super-admin");
  return <BillingView role={user.role} />;
}
