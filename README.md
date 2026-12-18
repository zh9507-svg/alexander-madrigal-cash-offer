# Alexander Madrigal — Cash Offer landing page

Static Vite + React page with one Vercel function. Originally built in Manus; this version drops the Manus login, database and tRPC server so it can run on Vercel.

## How a lead flows
1. The 3-step form on the page posts to `/api/submit-cash-offer`.
2. `api/submit-cash-offer.mjs` validates the answers (same option lists as `shared/cashOffer.ts`), drops honeypot spam, rate-limits bursts, and forwards the lead as JSON to a GoHighLevel inbound-webhook workflow.
3. The page shows the thank-you state only when GHL accepts the request, then fires the Meta Pixel `Lead` event (pixel 1516406992969091) with the request ID as `eventID`.

## Environment variables (Vercel → Settings → Environment Variables)
| Name | Required | What it is |
|---|---|---|
| `GHL_CASH_OFFER_WEBHOOK_URL` | Yes | URL of the GHL workflow's "Inbound Webhook" trigger. Without it the form returns an error. |
| `VITE_GOOGLE_MAPS_API_KEY` | No | Browser key with Places API enabled, for address autocomplete. Without it people type the address by hand. |

## Webhook payload sent to GHL
`eventId, offer ("Cash Offer"), locationId, firstName, phone (+1…), address1, city, state, postalCode, fullAddress, propertyType, propertyCondition, timeline, reasonSelling, lotSize, isHomeowner ("Yes"/"No"), contactConsent, consentTextVersion, submittedAt, sourceUrl, fbp, fbc, attribution{utm_source, utm_medium, utm_campaign, utm_content, utm_term, fbclid}`

## Commands
- `pnpm dev` — local dev server (the form needs `vercel dev` to reach the API)
- `pnpm build` — static build into `dist/public`
- `pnpm check` / `pnpm test` — types and API tests
