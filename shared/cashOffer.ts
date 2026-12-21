import { z } from "zod";

export const cashOfferPropertyTypes = [
  "Single Family Home",
  "Townhouse",
  "Condo",
  "Multi-Family (2-4 units)",
  "Mobile / Manufactured Home",
  "Commercial Property",
] as const;

export const cashOfferEligiblePropertyTypes = ["Single Family Home", "Condo"] as const;

export const cashOfferPropertyConditions = [
  "Excellent (move-in ready)",
  "Good (minor cosmetic updates needed)",
  "Fair (needs some repairs)",
  "Needs Work (significant repairs needed)",
  "Major Repairs Needed",
] as const;

export const cashOfferTimelines = [
  "As soon as possible",
  "Within 1 to 3 months",
  "Within 3 to 6 months",
  "6 to 12 months",
  "More than 12 months",
] as const;

export const cashOfferReasonsSelling = [
  "Relocating",
  "Divorce",
  "Inherited Property",
  "Downsizing",
  "Tired Landlord",
  "Financial Difficulty",
  "Property Needs Too Many Repairs",
  "Other",
] as const;

export const cashOfferLotSizes = [
  "6,000 sq ft or less",
  "6,000 to 10,000 sq ft",
  "10,000 sq ft or more",
  "Not sure",
] as const;

/** Returns US phone digits after removing commonly used phone punctuation. */
export function normalizeUsPhone(value: string): string {
  return value.replace(/[^0-9]/g, "");
}

const usPhoneSchema = z
  .string()
  .trim()
  .refine(
    value => /^[0-9\s().+-]+$/.test(value),
    "Phone number may contain only digits and standard phone punctuation",
  )
  .transform(normalizeUsPhone)
  .refine(
    value => value.length === 10 || (value.length === 11 && value.startsWith("1")),
    "Enter a valid 10-digit US phone number",
  );

const utmSchema = z
  .object({
    utm_source: z.string().max(500).optional(),
    utm_medium: z.string().max(500).optional(),
    utm_campaign: z.string().max(500).optional(),
    utm_content: z.string().max(500).optional(),
    utm_term: z.string().max(500).optional(),
  })
  .strict();

export const cashOfferSchema = z
  .object({
    streetAddress: z.string().min(5).max(200),
    city: z.string().min(2).max(100),
    state: z.literal("CA"),
    zipCode: z.string().regex(/^\d{5}$/, "Enter a 5-digit ZIP code"),
    propertyType: z.enum(cashOfferEligiblePropertyTypes),
    propertyCondition: z.enum(cashOfferPropertyConditions),
    timeline: z.enum(cashOfferTimelines),
    reasonSelling: z.enum(cashOfferReasonsSelling),
    lotSize: z.enum(cashOfferLotSizes),
    isHomeowner: z.boolean(),
    firstName: z.string().trim().min(2).max(80),
    phone: usPhoneSchema,
    consent: z.literal(true),
    requestId: z.string().uuid(),
    website: z.string().max(0).optional().default(""),
    utm: utmSchema.optional(),
  })
  .strict();

export type CashOfferInput = z.infer<typeof cashOfferSchema>;
