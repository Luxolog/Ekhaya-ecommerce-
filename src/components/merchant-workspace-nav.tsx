"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function MerchantWorkspaceNav() {
  const pathname = usePathname();
  const match = pathname.match(/^\/dashboard\/stores\/([^/]+)/);
  if (!match) return null;
  const storeId = match[1];
  const base = `/dashboard/stores/${storeId}`;
  const items = [
    ["Overview", base],
    ["Store setup", `${base}/setup`],
    ["Products", `${base}/products`],
    ["Orders", `${base}/orders`],
    ["Store design", `${base}/design`],
    ["Business profile", `${base}/settings/profile`],
    ["Payments", `${base}/settings/payments`],
    ["Delivery", `${base}/settings/shipping`],
    ["Domain", `${base}/settings/domain`],
    ["Email", `${base}/settings/email`],
    ["Discoverability", `${base}/discoverability`],
  ];
  return <header className="merchant-workspace-nav">
    <Link href="/dashboard" className="merchant-workspace-brand"><span className="merchant-workspace-mark">E</span>Ekhaya Digital <small>MERCHANT</small></Link>
    <nav aria-label="Merchant workspace">
      {items.map(([label, href]) => <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>{label}</Link>)}
    </nav>
    <Link href={base} className="merchant-workspace-back">Store workspace</Link>
  </header>;
}
