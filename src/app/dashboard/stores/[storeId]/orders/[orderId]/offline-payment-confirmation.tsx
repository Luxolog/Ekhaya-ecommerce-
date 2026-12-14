"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function OfflinePaymentConfirmation({ orderId }: { orderId: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function confirmPayment() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const supabase = createClient();
      const { error: rpcError } = await supabase.rpc("confirm_store_offline_order_payment", {
        p_order_id: orderId
      });
      if (rpcError) throw new Error(rpcError.message);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to confirm the offline payment.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="offline-payment-confirmation">
      <button className="button button-primary" type="button" onClick={confirmPayment} disabled={busy}>
        {busy ? "Confirming payment…" : "Confirm offline payment received"}
      </button>
      {error && <small role="alert">{error}</small>}
    </div>
  );
}
