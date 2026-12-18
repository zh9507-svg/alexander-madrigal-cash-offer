// Vercel Node function: validates a cash-offer request and forwards it to a GoHighLevel
// inbound-webhook workflow. The webhook URL lives only in the GHL_CASH_OFFER_WEBHOOK_URL
// environment variable. Success is reported only when GHL accepts the request.
import { cashOfferSchema } from "./_lib/schema.mjs";

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX = 5;
const hits = new Map();

/** Best-effort per-instance limit; Fluid Compute reuses instances so this catches bursts. */
function allow(ip, now = Date.now()) {
  for (const [key, entry] of hits) if (entry.expiresAt <= now) hits.delete(key);
  const entry = hits.get(ip);
  if (entry) {
    if (entry.count >= RATE_LIMIT_MAX) return false;
    entry.count += 1;
    return true;
  }
  if (hits.size > 10000) hits.clear();
  hits.set(ip, { count: 1, expiresAt: now + RATE_LIMIT_WINDOW_MS });
  return true;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ success: false });
  }

  let body;
  try {
    body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
  } catch {
    return res.status(400).json({ success: false });
  }

  const parsed = cashOfferSchema.safeParse(body);
  if (!parsed.success) return res.status(400).json({ success: false });
  const input = parsed.data;

  // Honeypot filled in: pretend success so bots don't retry, but send nothing.
  if (input.website) return res.status(200).json({ success: true, requestId: input.requestId });

  const forwarded = req.headers["x-forwarded-for"];
  const ip = (Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(",")[0])?.trim() || "unknown";
  if (!allow(ip)) return res.status(429).json({ success: false });

  const webhook = process.env.GHL_CASH_OFFER_WEBHOOK_URL;
  if (!webhook || !webhook.startsWith("https://")) return res.status(503).json({ success: false });

  const digits = input.phone;
  const payload = {
    eventId: input.requestId,
    offer: "Cash Offer",
    locationId: "VSMaOztKBU6gSklvaX6P",
    firstName: input.firstName,
    phone: "+" + (digits.length === 10 ? "1" : "") + digits,
    address1: input.streetAddress,
    city: input.city,
    state: input.state,
    postalCode: input.zipCode,
    fullAddress: `${input.streetAddress}, ${input.city}, ${input.state} ${input.zipCode}`,
    propertyType: input.propertyType,
    propertyCondition: input.propertyCondition,
    timeline: input.timeline,
    reasonSelling: input.reasonSelling,
    lotSize: input.lotSize,
    isHomeowner: input.isHomeowner ? "Yes" : "No",
    contactConsent: input.consent,
    consentTextVersion: "cash-offer-2026-12-18",
    submittedAt: new Date().toISOString(),
    sourceUrl: (input.sourceUrl || "").slice(0, 500),
    fbp: (input.fbp || "").slice(0, 254),
    fbc: (input.fbc || "").slice(0, 254),
    attribution: input.utm ?? {},
  };

  try {
    const response = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) return res.status(502).json({ success: false });
    return res.status(200).json({ success: true, requestId: input.requestId });
  } catch {
    return res.status(502).json({ success: false });
  }
}
