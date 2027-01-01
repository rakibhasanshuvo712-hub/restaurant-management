import { redirect } from "next/navigation";
import { getSessionUser, isDatabaseConfigured } from "@/lib/auth";
import { LoginShowcase } from "@/components/login-showcase";

export default async function LoginPage() {
  const user = await getSessionUser();
  if (user) {
    redirect("/dashboard");
  }
  return <LoginShowcase dbConfigured={isDatabaseConfigured()} />;
}
