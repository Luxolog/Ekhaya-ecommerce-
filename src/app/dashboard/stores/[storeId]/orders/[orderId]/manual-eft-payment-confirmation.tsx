"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function ManualEftPaymentConfirmation({ orderId, proofSubmitted }: { orderId: string; proofSubmitted: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  async function confirmPayment() {
    if (busy || confirmed || !proofSubmitted) return;
    setBusy(true);
    setError("");
    const supabase = createClient();
    const { error: rpcError } = await supabase.rpc("confirm_manual_eft_payment", { p_order_id: orderId });
    if (rpcError) {
      setError(rpcError.message || "Could not confirm the EFT payment.");
      setBusy(false);
      return;
    }
    setConfirmed(true);
    router.refresh();
    setBusy(false);
  }

  return <div className="manual-payment-confirmation">
    <p>Only use this after the full amount has cleared in your bank account and you have reviewed the submitted proof.</p>
    {!proofSubmitted && <p role="status">Waiting for the customer to submit proof of payment.</p>}
    <button type="button" className="button button-primary" disabled={busy || confirmed || !proofSubmitted} onClick={confirmPayment}>
      {busy ? "Confirming payment…" : confirmed ? "Payment confirmed" : "Confirm EFT received"}
    </button>
    {error && <p role="alert" className="form-error">{error}</p>}
  </div>;
}
