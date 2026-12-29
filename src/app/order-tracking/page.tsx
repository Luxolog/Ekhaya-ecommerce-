import OrderTrackingClient from "./tracking-client";

export const metadata = { title: "Track your order | Ekhaya Digital", description: "Check the status and delivery details of your Ekhaya online store order." };

export default function OrderTrackingPage() {
  return <main className="dashboard-shell"><header className="dashboard-header"><a className="brand" href="/"><span className="brand-mark">E</span><span>ekhaya<span className="brand-light"> digital</span></span></a></header><section className="dashboard-content"><div className="eyebrow">CUSTOMER SUPPORT</div><h1>Track your order</h1><p className="dashboard-lead">Enter the order number from your confirmation and the email address used at checkout.</p><OrderTrackingClient /></section></main>;
}
