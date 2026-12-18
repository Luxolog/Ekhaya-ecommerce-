# Inganathi Booking Enquiry Email Setup

## Customer flow
The Inganathi storefront displays a booking/enquiry form. It sends a request to the academy office; it does not book a date or time, check a calendar, or promise an appointment. Office staff contact the customer directly to arrange the lesson, service, dates, times, and next steps.

## Required runtime environment
Configure these secrets in the hosting environment for the Hub application:

- `INGANATHI_ENQUIRY_EMAILS`: comma-separated office/admin recipient email addresses (for example, `office@example.co.za,admin@example.co.za`). Replace examples with approved Inganathi mailboxes.
- `CONTACT_SMTP_HOST` or `DEPLOYMENT_SMTP_HOST`: SMTP hostname.
- `CONTACT_SMTP_USER` or `DEPLOYMENT_SMTP_USER`: SMTP username.
- `CONTACT_SMTP_PASS` or `DEPLOYMENT_SMTP_PASSWORD`: SMTP password/credential.
- `CONTACT_SMTP_PORT` or `DEPLOYMENT_SMTP_PORT`: SMTP port, normally 465 for implicit TLS or 587 for STARTTLS.
- `CONTACT_FROM_EMAIL`: sender address authorized by the SMTP account; defaults to SMTP username.

Do not put real secrets in source control. The endpoint returns a clear configuration error until recipient addresses and SMTP credentials are configured.

## Verification before launch
1. Configure the real office recipient mailbox(es) and SMTP credentials in the approved hosting environment.
2. Submit a test enquiry using a customer test address and verify each configured recipient receives it.
3. Verify reply-to points to the customer's email and the office can contact them directly.
4. Test invalid fields, spam honeypot, SMTP failure, and success confirmation.
5. Confirm office-owned scheduling wording; no calendar/slot/date picker appears.
6. Keep Inganathi unpublished until test evidence and launch approval are recorded.
