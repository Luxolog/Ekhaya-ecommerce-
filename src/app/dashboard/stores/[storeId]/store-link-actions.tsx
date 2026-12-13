"use client";

import { useState } from "react";

export default function StoreLinkActions({ url, isPublished }: { url: string; isPublished: boolean }) {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="store-link-actions">
      <p><a href={url} target="_blank" rel="noopener noreferrer">{url}</a></p>
      <div className="store-publish-row">
        <button className="button button-outline" type="button" onClick={copyLink} disabled={!isPublished}>
          {copied ? "Link copied ✓" : "Copy store link"}
        </button>
        {isPublished
          ? <a className="text-link" href={url} target="_blank" rel="noopener noreferrer">Open customer storefront ↗</a>
          : <span className="field-hint">This link becomes available when you publish the store.</span>}
      </div>
    </div>
  );
}
