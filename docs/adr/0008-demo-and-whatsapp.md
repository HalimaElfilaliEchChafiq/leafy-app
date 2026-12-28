# 8. Demonstration mode and WhatsApp orders

Status: accepted, December 2026

## Context

LEAFY is a real brand. A public demonstration must not take money or personal data from a visitor who believes that the store is open. In Morocco, small brands usually confirm orders on WhatsApp and are paid in cash on delivery.

## Decision

- `STORE_MODE` is `demo` by default. A notice is shown on every page, checkout asks for a first name and a city only, and stock does not change.
- `STORE_MODE=live` also asks for a phone number and an address, and reduces stock. It refuses to open the admin area without `ADMIN_PASSWORD` and `SESSION_SECRET`.
- Checkout stores the order and prepares a WhatsApp message with its summary. The customer sends it. There is no card payment.
- The phone number of the brand is read from `STORE_WHATSAPP_NUMBER` and is not in the repository.

## Consequences

An order counts only when the founder confirms it. That fits cash on delivery, where a call or a message is needed anyway.
