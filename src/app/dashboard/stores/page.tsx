import { redirect } from "next/navigation";

// Keep the legacy /dashboard/stores URL working. The main dashboard is the
// canonical store list and already contains the create-store action.
export default function StoresIndexPage() {
  redirect("/dashboard");
}
