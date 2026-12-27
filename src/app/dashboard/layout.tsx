import type { ReactNode } from "react";
import MerchantWorkspaceNav from "@/components/merchant-workspace-nav";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <div className="merchant-dashboard-frame"><MerchantWorkspaceNav />{children}</div>;
}
