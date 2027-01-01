import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { UsersView } from "@/components/users-view";

export default async function UsersPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role === "STAFF") redirect("/dashboard");
  return <UsersView currentUserId={user.id} currentRole={user.role} />;
}
