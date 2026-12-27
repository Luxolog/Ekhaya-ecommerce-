import MerchantWorkspaceNav from "@/components/merchant-workspace-nav";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <div className="merchant-dashboard-frame"><MerchantWorkspaceNav />{children}</div>;
}
