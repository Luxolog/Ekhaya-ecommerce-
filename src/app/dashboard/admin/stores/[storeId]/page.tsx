import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import StoreSupportAccessForm from "./StoreSupportAccessForm";

export default async function PlatformAdminStoreSupportPage({
  params,
}: {
  params: Promise<{ storeId: string }>;
}) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("platform_role")
    .eq("id", authData.user.id)
    .maybeSingle();
  if (profile?.platform_role !== "admin") redirect("/dashboard");

  return <StoreSupportAccessForm storeId={storeId} />;
}
