"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

const allowed: Record<string, string[]> = {
  pending: ["processing","cancelled"],
  payment_pending: ["processing","cancelled"],
  paid: ["processing","cancelled"],
  processing: ["fulfilled","cancelled"],
  fulfilled: ["completed"],
  completed: [],
  cancelled: [],
  refunded: [],
};

export default function OrderStatusControl({ storeId, orderId, currentStatus }: { storeId: string; orderId: string; currentStatus: string }) {
  const [status, setStatus] = useState(currentStatus);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const options = allowed[status] ?? [];

  async function update(next: string) {
    if (!options.includes(next)) return;
    setBusy(true); setMessage("");
    const supabase = createClient();
    const { error } = await supabase.from("orders").update({ status: next }).eq("id", orderId).eq("store_id", storeId);
    if (error) setMessage(error.message);
    else { setStatus(next); setMessage("Order updated"); }
    setBusy(false);
  }

  return <div className="order-status-action">
    {options.length ? <select aria-label="Update order status" disabled={busy} value="" onChange={(event) => { if (event.target.value) void update(event.target.value); }}>
      <option value="">Update status…</option>{options.map((value) => <option key={value} value={value}>{value.replace("_"," ")}</option>)}
    </select> : <span className="field-hint">No further actions</span>}
    {message ? <small role="status">{message}</small> : null}
  </div>;
}
