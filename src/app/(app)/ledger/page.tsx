import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { LedgerView } from "@/components/ledger-view";

export default async function LedgerPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role === "STAFF") redirect("/dashboard");
  return <LedgerView currencySymbol={user.currencySymbol} />;
}
