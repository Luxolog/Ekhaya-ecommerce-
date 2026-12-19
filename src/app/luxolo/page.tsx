import Link from "next/link";
import { ArrowUpRight, MessageCircle, ShieldCheck, Sparkles } from "lucide-react";

export const metadata = {
  title: "Ask Luxolo — Your Ekhaya Guide",
  description: "Meet Luxolo, your friendly guide to Ekhaya Technologies platforms and digital business solutions.",
};

export default function LuxoloPage() {
  return (
    <main className="luxolo-page">
      <nav className="luxolo-page-nav">
        <Link href="/" className="luxolo-page-brand"><span>E</span> EKHAYA TECHNOLOGIES</Link>
        <Link href="/">Back to home <ArrowUpRight size={15} /></Link>
      </nav>
      <section className="luxolo-page-hero">
        <div className="luxolo-page-badge"><Sparkles size={15} /> YOUR EKHAYA GUIDE</div>
        <div className="luxolo-page-avatar"><MessageCircle size={34} /><span /></div>
        <h1>Meet <em>Luxolo.</em></h1>
        <p className="luxolo-page-lead">A warm welcome. Clear answers. A helping hand whenever you need one.</p>
        <p className="luxolo-page-description">Whether you're exploring Ekhaya Technologies, choosing a platform for your business, or looking for your next step, Luxolo is here to make things easier.</p>
        <Link className="luxolo-page-cta" href="/?askLuxolo=1">Chat with Luxolo <ArrowUpRight size={17} /></Link>
        <div className="luxolo-page-trust"><ShieldCheck size={16} /> Public information only. Private account help is available after sign-in.</div>
      </section>
      <section className="luxolo-page-topics">
        <div><span>01</span><strong>Explore Ekhaya</strong><p>Understand our platforms and the problems they help solve.</p></div>
        <div><span>02</span><strong>Find your next step</strong><p>Get guidance on which digital tools could fit your business.</p></div>
        <div><span>03</span><strong>Get pointed in the right direction</strong><p>Find helpful pages and know where to ask for account-specific support.</p></div>
      </section>
      <footer className="luxolo-page-footer">Luxolo · Part of Ekhaya Technologies <Link href="/contact/">Talk to our team</Link></footer>
    </main>
  );
}
