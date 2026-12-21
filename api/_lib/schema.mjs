// Server-side copy of shared/cashOffer.ts (plain JS so the Vercel function needs no TS build).
// Keep the option lists in sync with shared/cashOffer.ts; a test checks they match.
import { z } from "zod";

export const propertyTypes = ["Single Family Home", "Townhouse", "Condo", "Multi-Family (2-4 units)", "Mobile / Manufactured Home", "Commercial Property"];
export const eligiblePropertyTypes = ["Single Family Home", "Condo"];
export const propertyConditions = ["Excellent (move-in ready)", "Good (minor cosmetic updates needed)", "Fair (needs some repairs)", "Needs Work (significant repairs needed)", "Major Repairs Needed"];
export const timelines = ["As soon as possible", "Within 1 to 3 months", "Within 3 to 6 months", "6 to 12 months", "More than 12 months"];
export const reasonsSelling = ["Relocating", "Divorce", "Inherited Property", "Downsizing", "Tired Landlord", "Financial Difficulty", "Property Needs Too Many Repairs", "Other"];
export const lotSizes = ["6,000 sq ft or less", "6,000 to 10,000 sq ft", "10,000 sq ft or more", "Not sure"];

const phone = z
  .string()
  .trim()
  .refine(v => /^[0-9\s().+-]+$/.test(v))
  .transform(v => v.replace(/[^0-9]/g, ""))
  .refine(v => v.length === 10 || (v.length === 11 && v.startsWith("1")))
  .transform(v => (v.length === 11 ? v.slice(1) : v));

const utmValue = z.string().max(500).optional();

export const cashOfferSchema = z
  .object({
    streetAddress: z.string().trim().min(5).max(200),
    city: z.string().trim().min(2).max(100),
    state: z.literal("CA"),
    zipCode: z.string().regex(/^\d{5}$/),
    propertyType: z.enum(eligiblePropertyTypes),
    propertyCondition: z.enum(propertyConditions),
    timeline: z.enum(timelines),
    reasonSelling: z.enum(reasonsSelling),
    lotSize: z.enum(lotSizes),
    isHomeowner: z.boolean(),
    firstName: z.string().trim().min(2).max(80),
    phone,
    consent: z.literal(true),
    requestId: z.string().uuid(),
    website: z.string().max(200).optional().default(""),
    utm: z.object({ utm_source: utmValue, utm_medium: utmValue, utm_campaign: utmValue, utm_content: utmValue, utm_term: utmValue, fbclid: utmValue }).strict().optional(),
    fbp: z.string().max(500).optional(),
    fbc: z.string().max(500).optional(),
    sourceUrl: z.string().max(2000).optional(),
  })
  .strict();
