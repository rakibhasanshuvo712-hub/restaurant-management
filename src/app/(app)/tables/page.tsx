import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { TablesView } from "@/components/tables-view";

export default async function TablesPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return <TablesView role={user.role} />;
}
