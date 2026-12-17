"use client";

import { FormEvent, useEffect, useState } from "react";

type BookingSlot = { startsAt: string; endsAt: string };
type Props = {
  storeId: string;
  storeSlug: string;
  serviceProductId: string;
  serviceName: string;
  travelRequired?: boolean;
};

function localDateValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function BookingForm({
  storeId,
  storeSlug,
  serviceProductId,
  serviceName,
  travelRequired = false,
}: Props) {
  const [date, setDate] = useState(() => localDateValue(new Date()));
  const [slots, setSlots] = useState<BookingSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState("");
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [requestKey, setRequestKey] = useState(() => crypto.randomUUID());

  useEffect(() => {
    let active = true;
    setLoadingSlots(true);
    setError("");
    setSelectedSlot("");
    fetch(
      `/api/bookings/availability?store=${encodeURIComponent(storeSlug)}&service=${encodeURIComponent(serviceProductId)}&date=${encodeURIComponent(date)}`,
      { cache: "no-store" }
    )
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Could not load appointment times.");
        return payload.slots as BookingSlot[];
      })
      .then((data) => { if (active) setSlots(data); })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "Could not load appointment times.");
      })
      .finally(() => { if (active) setLoadingSlots(false); });
    return () => { active = false; };
  }, [date, storeSlug, serviceProductId]);

  async function submitBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (!selectedSlot) {
      setError("Please choose an available appointment time.");
      return;
    }
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const payload = {
      storeId,
      serviceProductId,
      requestKey,
      startsAt: selectedSlot,
      travelRequired,
      customerName: String(form.get("customerName") ?? ""),
      customerEmail: String(form.get("customerEmail") ?? ""),
      customerPhone: String(form.get("customerPhone") ?? ""),
      customerAddress: String(form.get("customerAddress") ?? ""),
      customerNote: String(form.get("customerNote") ?? ""),
      website: String(form.get("website") ?? ""),
    };
    setSubmitting(true);
    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Booking request could not be sent.");
      setSuccess(`Booking request received. Reference: ${result.bookingReference}`);
      formElement.reset();
      setSelectedSlot("");
      setRequestKey(crypto.randomUUID());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Booking request could not be sent.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="rounded-xl border p-5" aria-labelledby="booking-form-title">
      <h2 id="booking-form-title" className="text-xl font-semibold">Book {serviceName}</h2>
      <p className="mt-1 text-sm text-gray-600">Choose a date and available appointment time to request a booking.</p>
      <form className="mt-4 space-y-4" onSubmit={submitBooking}>
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="booking-date">Appointment date</label>
          <input id="booking-date" type="date" required value={date} min={localDateValue(new Date())}
            onChange={(event) => setDate(event.target.value)} className="w-full rounded-md border p-2" />
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Available times</legend>
          {loadingSlots ? <p className="text-sm">Loading times…</p> :
            slots.length === 0 ? <p className="text-sm text-gray-600">No available times for this date. Please try another day.</p> :
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {slots.map((slot) => {
                const value = slot.startsAt;
                const label = new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
                return <label key={value} className={`cursor-pointer rounded-md border p-2 text-center text-sm ${selectedSlot === value ? "border-black bg-gray-100 font-semibold" : ""}`}>
                  <input className="sr-only" type="radio" name="booking-slot" value={value}
                    checked={selectedSlot === value} onChange={() => setSelectedSlot(value)} />
                  {label}
                </label>;
              })}
            </div>}
        </fieldset>
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="booking-name">Full name</label>
          <input id="booking-name" name="customerName" autoComplete="name" required minLength={2} maxLength={100} className="w-full rounded-md border p-2" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="booking-email">Email</label>
          <input id="booking-email" name="customerEmail" type="email" autoComplete="email" required maxLength={254} className="w-full rounded-md border p-2" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="booking-phone">Phone (optional)</label>
          <input id="booking-phone" name="customerPhone" type="tel" autoComplete="tel" maxLength={30} className="w-full rounded-md border p-2" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="booking-address">Service address</label>
          <textarea id="booking-address" name="customerAddress" autoComplete="street-address" required minLength={8} maxLength={500} rows={3} className="w-full rounded-md border p-2" />
          {travelRequired && <p className="mt-1 text-xs text-gray-600">Driving time will be checked before your request is accepted.</p>}
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="booking-note">Additional details (optional)</label>
          <textarea id="booking-note" name="customerNote" maxLength={1000} rows={2} className="w-full rounded-md border p-2" />
        </div>
        <div className="absolute -left-[10000px]" aria-hidden="true">
          <label htmlFor="booking-website">Website</label>
          <input id="booking-website" name="website" tabIndex={-1} autoComplete="off" />
        </div>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        {success && <p role="status" className="text-sm text-green-700">{success}</p>}
        <button type="submit" disabled={submitting || loadingSlots || !selectedSlot}
          className="w-full rounded-md bg-black px-4 py-3 font-medium text-white disabled:opacity-50">
          {submitting ? "Sending request…" : "Request booking"}
        </button>
        <p className="text-xs text-gray-500">This submits a booking request; the business may need to confirm it.</p>
      </form>
    </section>
  );
}
