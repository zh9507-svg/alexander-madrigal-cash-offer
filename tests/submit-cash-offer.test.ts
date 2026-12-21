import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import handler from "../api/submit-cash-offer.mjs";
import * as server from "../api/_lib/schema.mjs";
import * as shared from "../shared/cashOffer";

const valid = () => ({
  streetAddress: "123 Main St", city: "Irvine", state: "CA", zipCode: "92618",
  propertyType: "Condo", propertyCondition: "Fair (needs some repairs)", timeline: "As soon as possible",
  reasonSelling: "Relocating", lotSize: "6,000 to 10,000 sq ft", isHomeowner: true,
  firstName: "Test", phone: "(949) 555-0142", consent: true,
  requestId: crypto.randomUUID(), website: "", utm: { utm_source: "meta" },
});

function call(body: unknown, ip = crypto.randomUUID()) {
  const res: { statusCode?: number; body?: any; headers: Record<string, string> } = { headers: {} };
  const resObj = {
    setHeader: (k: string, v: string) => { res.headers[k] = v; return resObj; },
    status: (code: number) => { res.statusCode = code; return resObj; },
    json: (b: unknown) => { res.body = b; return resObj; },
  };
  return Promise.resolve(handler({ method: "POST", body, headers: { "x-forwarded-for": ip } } as any, resObj as any)).then(() => res);
}

describe("submit-cash-offer", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    process.env.GHL_CASH_OFFER_WEBHOOK_URL = "https://example.invalid/hook";
    fetchMock.mockReset().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("forwards a valid request to GHL with an E.164 phone", async () => {
    const res = await call(valid());
    expect(res.statusCode).toBe(200);
    const sent = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(sent.phone).toBe("+19495550142");
    expect(sent.offer).toBe("Cash Offer");
    expect(sent.fullAddress).toBe("123 Main St, Irvine, CA 92618");
  });

  it("rejects bad input without calling GHL", async () => {
    const res = await call({ ...valid(), zipCode: "abc" });
    expect(res.statusCode).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("drops honeypot submissions silently", async () => {
    const res = await call({ ...valid(), website: "spam.example" });
    expect(res.statusCode).toBe(200);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reports failure when GHL rejects", async () => {
    fetchMock.mockResolvedValue({ ok: false });
    expect((await call(valid())).statusCode).toBe(502);
  });

  it("returns 503 when the webhook is not configured", async () => {
    delete process.env.GHL_CASH_OFFER_WEBHOOK_URL;
    expect((await call(valid())).statusCode).toBe(503);
  });

  it("rate-limits bursts from one IP", async () => {
    const ip = "203.0.113.9";
    for (let i = 0; i < 5; i++) expect((await call(valid(), ip)).statusCode).toBe(200);
    expect((await call(valid(), ip)).statusCode).toBe(429);
  });

  it("keeps server option lists in sync with the shared form options", () => {
    expect(server.propertyTypes).toEqual([...shared.cashOfferPropertyTypes]);
    expect(server.propertyConditions).toEqual([...shared.cashOfferPropertyConditions]);
    expect(server.timelines).toEqual([...shared.cashOfferTimelines]);
    expect(server.reasonsSelling).toEqual([...shared.cashOfferReasonsSelling]);
    expect(server.lotSizes).toEqual([...shared.cashOfferLotSizes]);
    expect(server.eligiblePropertyTypes).toEqual([...shared.cashOfferEligiblePropertyTypes]);
  });

  it("accepts only single-family homes and condos, and only the current lot sizes", async () => {
    for (const propertyType of ["Single Family Home", "Condo"]) {
      expect((await call({ ...valid(), propertyType }, `198.51.100.${propertyType.length}`)).statusCode).toBe(200);
    }
    for (const propertyType of ["Townhouse", "Multi-Family (2-4 units)", "Mobile / Manufactured Home", "Commercial Property"]) {
      expect((await call({ ...valid(), propertyType }, "198.51.100.50")).statusCode).toBe(400);
    }
    for (const lotSize of ["6,000 sq ft or under", "7,000–10,000 sq ft", "10,000+ sq ft", "6K to 10K sq ft"]) {
      expect((await call({ ...valid(), lotSize }, "198.51.100.60")).statusCode).toBe(400);
    }
    expect((await call({ ...valid(), lotSize: "Not sure" }, "198.51.100.70")).statusCode).toBe(200);
  });
});
