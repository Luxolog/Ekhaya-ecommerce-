import Link from "next/link";

export default function LuxoloStoreReadiness({ storeId, hasBlueprint }: { storeId: string; hasBlueprint: boolean }) {
  if (!hasBlueprint) return null;

  return (
    <section className="store-settings-grid">
      <article>
        <div className="eyebrow">LUXOLO STORE BLUEPRINT</div>
        <h2>Your store draft is ready to customise.</h2>
        <p>Luxolo's reviewed business copy and setup ideas are saved in this unpublished store. Confirm your real product prices, images, stock, contact information and store policies before publishing.</p>
        <div className="store-publish-row">
          <Link className="text-link" href={`/dashboard/stores/${storeId}/design`}>Customise theme and colours →</Link>
          <Link className="text-link" href={`/dashboard/stores/${storeId}/products`}>Add real products and prices →</Link>
        </div>
      </article>
      <article>
        <div className="eyebrow">STORE READINESS</div>
        <h2>Review before publishing</h2>
        <ul>
          <li>Business name and homepage content</li>
          <li>Logo and real product images</li>
          <li>Product prices, stock and categories</li>
          <li>Contact details and customer policies</li>
          <li>Payment account and checkout</li>
          <li>Delivery and collection settings</li>
          <li>Domain and storefront preview</li>
        </ul>
        <p className="field-hint">Complete your settings and use Publish only when you're ready. Luxolo never publishes automatically.</p>
      </article>
      <article>
        <div className="eyebrow">STANDALONE PAID SERVICE</div>
        <h2>Ekhaya SEO · R49</h2>
        <p>Optional store search-visibility and optimization service. It is separate from Luxolo store building and your base plan.</p>
        <span className="field-hint">SEO checkout and activation are still being built.</span>
      </article>
    </section>
  );
}
