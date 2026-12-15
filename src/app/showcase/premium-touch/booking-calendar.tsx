"use client";

import { useEffect, useMemo, useState } from "react";

type Service = { id: string; name: string; brandCode: string };
type Slot = { slot_start: string; slot_end: string };
const services: Service[] = [
  { id: "5b8ee5ee-9c15-4a34-8dbd-899b95589c18", name: "Upholstery Cleaning", brandCode: "premium_touch" },
  { id: "4ba3c8ab-acbc-4bf6-9451-d27ab8b3b950", name: "Carpet Cleaning", brandCode: "premium_touch" },
  { id: "927b832f-b3b6-41b8-8195-4304c9c28a29", name: "Domestic Cleaning", brandCode: "premium_touch" },
  { id: "0798ea05-bbac-4dc8-9fd3-fb879801c856", name: "Commercial Cleaning", brandCode: "premium_touch" },
  { id: "3d67df4e-bddf-42e0-90f1-e58bb8561585", name: "Black Race Sneaker Wash", brandCode: "black_race" },
];

const inputStyle = { width: "100%", padding: "13px 14px", border: "1px solid #cbd1d8", borderRadius: 4, background: "#fff", color: "#101b2b", marginTop: 7, boxSizing: "border-box" as const };
const labelStyle = { display: "block", color: "#263445", fontSize: 13, fontWeight: 750, marginBottom: 15 };

export default function PremiumTouchBooking() {
  const [serviceId, setServiceId] = useState(services[0].id);
  const [date, setDate] = useState("");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slot, setSlot] = useState("");
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotsError, setSlotsError] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const service = useMemo(() => services.find((item) => item.id === serviceId) ?? services[0], [serviceId]);
  const minDate = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  useEffect(() => {
    if (!date || !serviceId) return;
    let active = true;
    setLoadingSlots(true); setSlots([]); setSlot(""); setSlotsError("");
    fetch(`/api/public/service-bookings?storeSlug=premium-touch-cleaners&serviceProductId=${encodeURIComponent(serviceId)}&date=${date}`, { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Availability could not be loaded.");
        return data;
      })
      .then((data) => { if (active) setSlots(data.slots ?? []); })
      .catch((reason) => { if (active) setSlotsError(reason instanceof Error ? reason.message : "Availability could not be loaded."); })
      .finally(() => { if (active) setLoadingSlots(false); });
    return () => { active = false; };
  }, [date, serviceId]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSubmitting(true); setError(""); setConfirmation("");
    try {
      const response = await fetch("/api/public/service-bookings", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storeSlug: "premium-touch-cleaners", serviceProductId: service.id, brandCode: service.brandCode,
          customerName: name, customerEmail: email, customerPhone: phone, customerAddress: address, startAt: slot, customerNote: note }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Your booking request could not be submitted.");
      setConfirmation(`Your request has been received. Booking reference: ${data.bookingReference}. Premium Touch must confirm the appointment.`);
      setSlot(""); setDate(""); setName(""); setEmail(""); setPhone(""); setAddress(""); setNote("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Your booking request could not be submitted.");
    } finally { setSubmitting(false); }
  }

  return <div style={{ background: "#f7f7f5", border: "1px solid #e1e4e7", borderRadius: 8, padding: "clamp(20px,4vw,34px)", maxWidth: 900 }}>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))", gap: 20 }}>
      <div>
        <label style={labelStyle}>1. Choose your service
          <select value={serviceId} onChange={(event) => { setServiceId(event.target.value); setDate(""); setSlot(""); }} style={inputStyle}>
            {services.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        <label style={labelStyle}>2. Choose a date
          <input type="date" required min={minDate} max={new Date(Date.now() + 90 * 86400000).toISOString().slice(0,10)} value={date} onChange={(event) => setDate(event.target.value)} style={inputStyle}/>
        </label>
      </div>
      <div>
        <div style={{ color: "#263445", fontSize: 13, fontWeight: 750, marginBottom: 10 }}>3. Available appointment times</div>
        {!date && <p style={{ color: "#687482", fontSize: 14 }}>Select a service and date to see available times.</p>}
        {loadingSlots && <p>Checking the calendar…</p>}
        {slotsError && <p role="alert" style={{ color: "#b42318", fontSize: 13 }}>{slotsError}</p>}
        {date && !loadingSlots && !slotsError && slots.length === 0 && <p style={{ color: "#687482", fontSize: 13 }}>No appointment times are currently available for this date. Try another date.</p>}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(90px,1fr))", gap: 8 }}>
          {slots.map((item) => {
            const time = new Date(item.slot_start).toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Johannesburg" });
            return <button key={item.slot_start} type="button" onClick={() => setSlot(item.slot_start)} aria-pressed={slot === item.slot_start}
              style={{ padding: "11px 8px", border: slot === item.slot_start ? "2px solid #d52d25" : "1px solid #cbd1d8", background: slot === item.slot_start ? "#fff0ee" : "#fff", color: "#101b2b", borderRadius: 4, fontWeight: 800, cursor: "pointer" }}>{time}</button>;
          })}
        </div>
        {slot && <p style={{ color: "#187044", fontSize: 13, fontWeight: 750 }}>Selected: {new Date(slot).toLocaleString("en-ZA", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Johannesburg" })}</p>}
      </div>
    </div>
    <form onSubmit={submit} style={{ borderTop: "1px solid #dfe3e7", marginTop: 24, paddingTop: 24 }}>
      <h3 style={{ font: "27px Georgia,serif", margin: "0 0 18px" }}>4. Your details</h3>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: "0 16px" }}>
        <label style={labelStyle}>Full name<input required minLength={2} maxLength={120} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} style={inputStyle}/></label>
        <label style={labelStyle}>Email address<input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} style={inputStyle}/></label>
        <label style={labelStyle}>Phone number<input required type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} style={inputStyle}/></label>
        <label style={labelStyle}>Service address<input required minLength={8} maxLength={300} autoComplete="street-address" placeholder="Street, suburb, city" value={address} onChange={(e) => setAddress(e.target.value)} style={inputStyle}/></label>
      </div>
      <label style={labelStyle}>Additional information (optional)<textarea maxLength={1000} rows={3} value={note} onChange={(e) => setNote(e.target.value)} style={inputStyle}/></label>
      <button type="submit" disabled={!slot || submitting} style={{ background: !slot || submitting ? "#9ca5af" : "#d52d25", color: "#fff", border: 0, borderRadius: 4, padding: "15px 22px", fontWeight: 900, cursor: !slot || submitting ? "not-allowed" : "pointer" }}>{submitting ? "Sending request…" : "Submit booking request"}</button>
      <p style={{ color: "#687482", fontSize: 12, lineHeight: 1.6, marginTop: 12 }}>Your appointment is a request, not a confirmed booking. Premium Touch will review it and contact you.</p>
      {error && <p role="alert" style={{ color: "#b42318", fontWeight: 700 }}>{error}</p>}
      {confirmation && <p role="status" style={{ background: "#e8f5ed", color: "#14532d", padding: 14, borderRadius: 4 }}>{confirmation}</p>}
    </form>
  </div>;
}
