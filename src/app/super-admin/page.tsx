import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { SuperAdminView } from "@/components/super-admin-view";

export default async function SuperAdminPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!user.isSuperAdmin) redirect("/dashboard");
  return <SuperAdminView adminName={user.name} />;
}
