"use client";

import { useState } from "react";

type Props = { storeId: string; bookingId: string; initialStatus: string };

const statuses = ["requested", "confirmed", "in_progress", "completed", "cancelled", "no_show"];

export default function BookingStatusControl({ storeId, bookingId, initialStatus }: Props) {
  const [status, setStatus] = useState(initialStatus);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function updateStatus(nextStatus: string) {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/stores/${storeId}/bookings`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId, status: nextStatus }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update booking.");
      setStatus(nextStatus);
      setMessage("Saved");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update booking.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="order-list-actions">
      <select aria-label="Booking status" value={status} disabled={busy} onChange={(event) => void updateStatus(event.target.value)}>
        {statuses.map((item) => <option value={item} key={item}>{item.replaceAll("_", " ")}</option>)}
      </select>
      <small role="status">{busy ? "Saving…" : message}</small>
    </div>
  );
}
