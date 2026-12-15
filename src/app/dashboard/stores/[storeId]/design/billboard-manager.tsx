"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Props = { storeId: string; initialPath: string | null };

export default function BillboardManager({ storeId, initialPath }: Props) {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const [path, setPath] = useState(initialPath);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const currentUrl = path ? supabase.storage.from("store-assets").getPublicUrl(path).data.publicUrl : null;

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  async function save() {
    if (!file && !path) { setMessage("Choose a billboard image first."); return; }
    if (file && file.size > 8 * 1024 * 1024) { setMessage("The billboard image must be 8 MB or smaller."); return; }
    if (file && !["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type)) { setMessage("Choose a JPG, PNG, WebP or AVIF image."); return; }
    setBusy(true); setMessage("");
    let uploadedPath: string | null = null;
    try {
      let nextPath = path;
      if (file) {
        const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
        uploadedPath = `${storeId}/billboard/${crypto.randomUUID()}.${ext}`;
        const { error } = await supabase.storage.from("store-assets").upload(uploadedPath, file, {
          cacheControl: "31536000", upsert: false, contentType: file.type,
        });
        if (error) throw error;
        nextPath = uploadedPath;
      }
      const response = await fetch(`/api/stores/${storeId}/theme`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ billboardPath: nextPath }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save the billboard.");
      if (path && path !== nextPath) await supabase.storage.from("store-assets").remove([path]);
      setPath(nextPath); setFile(null); setPreview(null);
      setMessage("Billboard saved. Your storefront will use this image.");
      router.refresh();
    } catch (error) {
      if (uploadedPath) await supabase.storage.from("store-assets").remove([uploadedPath]);
      setMessage(error instanceof Error ? error.message : "Could not save the billboard.");
    } finally { setBusy(false); }
  }

  async function remove() {
    if (!path) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/stores/${storeId}/theme`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ billboardPath: null }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not remove the billboard.");
      await supabase.storage.from("store-assets").remove([path]);
      setPath(null); setFile(null); setPreview(null);
      setMessage("Billboard removed.");
      router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not remove the billboard."); }
    finally { setBusy(false); }
  }

  return <section className="theme-customizer" style={{ marginTop: 28 }}>
    <div className="eyebrow">STOREFRONT BANNER</div>
    <h2>Hero / Billboard image</h2>
    <p>Upload your own artwork. It will display full-width directly below the storefront navigation, using the complete image without cropping.</p>
    {(preview || currentUrl) && <div style={{ margin: "18px 0", border: "1px solid #d9dde2", background: "#f4f5f6" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={preview || currentUrl || ""} alt="Billboard preview" style={{ display: "block", width: "100%", height: "auto", maxHeight: 420, objectFit: "contain" }} />
    </div>}
    <label style={{ display: "block", margin: "16px 0" }}>Choose billboard artwork
      <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(event) => {
        const selected = event.target.files?.[0] ?? null;
        if (selected && selected.size > 8 * 1024 * 1024) {
          event.currentTarget.value = "";
          setFile(null); setPreview(null); setMessage("The billboard image must be 8 MB or smaller."); return;
        }
        if (selected && !["image/jpeg", "image/png", "image/webp", "image/avif"].includes(selected.type)) {
          event.currentTarget.value = "";
          setFile(null); setPreview(null); setMessage("Choose a JPG, PNG, WebP or AVIF image."); return;
        }
        setFile(selected);
        setPreview(selected ? URL.createObjectURL(selected) : null);
        setMessage("");
      }} />
    </label>
    <p className="field-hint">Recommended: a wide, high-resolution image. JPG, PNG, WebP or AVIF; maximum 8 MB.</p>
    <div className="theme-save-row">
      <span role="status">{message}</span>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        {path && <button className="button button-outline" type="button" disabled={busy} onClick={remove}>Remove billboard</button>}
        <button className="button button-primary" type="button" disabled={busy || (!file && !path)} onClick={save}>{busy ? "Saving…" : "Save billboard"}</button>
      </div>
    </div>
  </section>;
}
