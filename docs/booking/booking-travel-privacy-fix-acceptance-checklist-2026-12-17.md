# Booking travel-window fix — acceptance checklist

Branch: security/booking-travel-privacy-20261217
Migration: 20261217110000_align_booking_travel_windows_and_revoke_public_origin.sql

## Required validation before merge / production
- [ ] Apply migration to disposable Supabase project/database only.
- [ ] Confirm migration compiles with exact live function signatures and all referenced columns.
- [ ] Anonymous and authenticated callers cannot execute get_public_service_booking_origin(text).
- [ ] Public slot RPC returns only slot_start/slot_end and never merchant origin/address.
- [ ] Existing requested/confirmed/in_progress booking with travel_required=true blocks overlapping service and its persisted travel window.
- [ ] Existing booking with travel_required=false uses service interval only.
- [ ] Blackout and inactive/unpublished store/service still suppress slots.
- [ ] create_public_service_booking rechecks slot under advisory lock and retains customer-address, service duration, brand, and 15-minute buffer validation.
- [ ] Concurrent booking attempts for the same slot cannot both succeed.
- [ ] New customer travel duration is obtained server-side from a trusted routing/estimation provider, not accepted as client-authoritative input.
- [ ] Slot search and booking submission use the same server-side travel estimate and 15-minute buffer; estimate failures fail closed with a safe customer-facing error.
- [ ] Verify Supabase function ACLs after migration; ensure no PUBLIC inherited execute grant remains.

## Current limitation
The slot RPC has no customer address parameter, so it cannot estimate a new customer's travel duration itself. This migration protects origin privacy and considers persisted booking travel windows, but the application/API must calculate a new customer's route estimate server-side and pass the resulting trusted duration into a consistent availability/booking contract before this milestone can be marked complete.
