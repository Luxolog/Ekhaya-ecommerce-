import Link from "next/link";
import "./product-pages.css";

export const metadata = {
  title: "Ekhaya POS | Sales & Stock, Made Simple",
  description: "A practical point-of-sale workspace for recording sales, managing stock and understanding your business.",
};

const features = [
  ["01", "Fast, clear sales", "Record in-person sales and keep transactions organised."],
  ["02", "Stock control", "Keep product quantities and stock movements visible."],
  ["03", "Business overview", "See useful sales summaries and track business activity."],
  ["04", "Simple daily workflow", "A straightforward workspace designed around everyday retail."],
  ["05", "Product catalogue", "Maintain product details and prices in one place."],
  ["06", "Built to grow", "Start with the essentials and expand your workflow over time."],
];

export default function POSPage() {
  return (
    <main className="ek-product-page">
      <header className="ep-header">
        <Link href="/" className="ep-brand">
          <span>E</span><b>EKHAYA<small>TECHNOLOGIES</small></b>
        </Link>
        <nav><Link href="/">Home</Link><a href="#features">Features</a><a href="#workflow">How it works</a></nav>
        <Link className="ep-head-cta" href="mailto:hello@ekhayatech.co.za">Talk to us ↗</Link>
      </header>
      <section className="ep-hero">
        <div>
          <label>EKHAYA POS · RETAIL OPERATIONS</label>
          <h1>Sales made simple.<br /><em>Business made clearer.</em></h1>
          <p>Keep sales, stock and everyday business activity organised with a practical point-of-sale system built for the way you work.</p>
          <div className="ep-actions">
            <a className="ep-button dark" href="mailto:hello@ekhayatech.co.za?subject=Ekhaya%20POS%20enquiry">Enquire about POS ↗</a>
            <a className="ep-button light" href="#features">Explore features ↓</a>
          </div>
          <small className="ep-note">PRACTICAL TOOLS · CLEAR WORKFLOWS · BUILT FOR BUSINESS</small>
        </div>
        <div className="ep-visual">
          <div className="ep-orbit" />
          <div className="ep-pos-screen">
            <div className="ep-screen-top"><b>EKHAYA POS</b><span>● LIVE WORKSPACE</span></div>
            <div className="ep-screen-content">
              <aside><b>Overview</b><span>New sale</span><span>Products</span><span>Stock</span><span>Reports</span></aside>
              <div>
                <small>BUSINESS OVERVIEW</small><h3>Today's activity</h3>
                <div className="ep-stats">
                  <article><small>SALES</small><b>R 4,820</b></article>
                  <article><small>TRANSACTIONS</small><b>32</b></article>
                  <article><small>STOCK ITEMS</small><b>128</b></article>
                </div>
                <div className="ep-bars"><i /><i /><i /><i /><i /><i /><i /><i /><i /></div>
                <div className="ep-receipt"><span>Recent sale</span><b>Order #0048 <em>Paid</em></b><b>Order #0047 <em>Paid</em></b></div>
              </div>
            </div>
          </div>
          <div className="ep-float">✓ <b>Sales. Stock. Together.</b></div>
        </div>
      </section>
      <section className="ep-benefits"><span>01 &nbsp; POINT OF SALE</span><span>02 &nbsp; STOCK MANAGEMENT</span><span>03 &nbsp; BUSINESS OVERVIEW</span></section>
      <section className="ep-section" id="features">
        <div className="ep-heading"><label>MADE FOR EVERYDAY BUSINESS</label><h2>The essentials,<br /><em>without the fuss.</em></h2><p>Spend less time juggling records and more time looking after your customers.</p></div>
        <div className="ep-grid">{features.map(([n, t, d]) => <article key={n}><small>{n} / FEATURE</small><h3>{t}</h3><p>{d}</p></article>)}</div>
      </section>
      <section className="ep-workflow" id="workflow">
        <div><label>A BETTER WAY TO WORK</label><h2>Know what's happening.<br /><em>Keep moving forward.</em></h2><p>Bring your sales and stock information into a consistent daily routine. Contact us to discuss the right setup for your business.</p></div>
        <a className="ep-button gold" href="mailto:hello@ekhayatech.co.za?subject=Ekhaya%20POS%20consultation">Start a conversation ↗</a>
      </section>
      <footer className="ep-footer"><b>Ekhaya Technologies</b><span>Practical digital solutions for businesses ready to move forward.</span><Link href="/">Back to Ekhaya Technologies ↗</Link></footer>
    </main>
  );
}
