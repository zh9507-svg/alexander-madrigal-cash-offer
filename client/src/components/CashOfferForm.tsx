import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, ChevronDown, Home, Loader2, LockKeyhole, MapPin, Phone, ShieldCheck } from "lucide-react";
import { metaBrowserIds, trackPixel } from "@/lib/pixel";
import { loadGoogleMapsPlaces } from "@/lib/googleMaps";

type Field = "streetAddress" | "city" | "zipCode" | "propertyType" | "propertyCondition" | "timeline" | "reasonSelling" | "lotSize" | "isHomeowner" | "firstName" | "phone" | "consent";
type FormValues = Record<Exclude<Field, "consent">, string> & { consent: boolean };
const initialValues: FormValues = { streetAddress: "", city: "", zipCode: "", propertyType: "", propertyCondition: "", timeline: "", reasonSelling: "", lotSize: "", isHomeowner: "", firstName: "", phone: "", consent: false };
import { cashOfferEligiblePropertyTypes as eligiblePropertyTypes, cashOfferLotSizes as lotSizes, cashOfferPropertyConditions as conditions, cashOfferPropertyTypes as propertyTypes, cashOfferReasonsSelling as reasons, cashOfferTimelines as timelines } from "@shared/cashOffer";

export default function CashOfferForm() {
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<FormValues>(initialValues);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [ineligible, setIneligible] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [requestId, setRequestId] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const addressInputRef = useRef<HTMLInputElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const honeypotRef = useRef<HTMLInputElement>(null);
  const [isPending, setIsPending] = useState(false);
  const headings = ["Let’s start with your property.", "A few details about your home.", "Where can we reach you?"];
  const subtitles = ["Tell us where your home is. We’ll take it from there.", "This helps us understand your home and your timeline.", "Your details stay private. No obligation, ever."];

  useEffect(() => { setRequestId(crypto.randomUUID()); }, []);

  useEffect(() => {
    if (step !== 0 || submitted) return;
    let cancelled = false;
    let placeChangedListener: google.maps.MapsEventListener | undefined;
    let autocomplete: google.maps.places.Autocomplete | undefined;

    loadGoogleMapsPlaces().then(() => {
      if (cancelled || !addressInputRef.current || !window.google) return;
      autocomplete = new window.google.maps.places.Autocomplete(addressInputRef.current, {
        componentRestrictions: { country: "us" },
        types: ["address"],
        fields: ["address_components", "formatted_address"],
      });
      placeChangedListener = autocomplete.addListener("place_changed", () => {
        const place = autocomplete?.getPlace();
        const components = place?.address_components ?? [];
        const component = (type: string) => components.find(item => item.types.includes(type))?.long_name ?? "";
        const street = [component("street_number"), component("route")].filter(Boolean).join(" ");
        const city = component("locality") || component("postal_town") || component("sublocality_level_1");
        const zipCode = component("postal_code");
        if (street) update("streetAddress", street);
        else if (place?.formatted_address) update("streetAddress", place.formatted_address);
        if (city) update("city", city);
        if (zipCode) update("zipCode", zipCode);
      });
    }).catch(() => {
      // Address lookup is an enhancement; manual entry remains available if Maps is unreachable.
    });

    return () => {
      cancelled = true;
      placeChangedListener?.remove();
    };
  }, [step, submitted]);

  function update(field: Field, value: string | boolean) {
    setValues(current => ({ ...current, [field]: value }));
    setErrors(current => ({ ...current, [field]: undefined }));
    setSubmitError("");
  }

  function validate() {
    const next: Partial<Record<Field, string>> = {};
    if (step === 0) {
      if (values.streetAddress.trim().length < 5) next.streetAddress = "Please enter your full street address.";
      if (values.city.trim().length < 2) next.city = "Please enter your city.";
      if (!/^\d{5}$/.test(values.zipCode)) next.zipCode = "Enter a 5-digit ZIP code.";
    } else if (step === 1) {
      for (const field of ["propertyType", "propertyCondition", "timeline", "reasonSelling", "lotSize", "isHomeowner"] as const) if (!values[field]) next[field] = "Please select an answer.";
    } else {
      if (values.firstName.trim().length < 2) next.firstName = "Please enter your first name.";
      const digits = values.phone.replace(/\D/g, "");
      if (!/^[0-9\s().+-]+$/.test(values.phone) || !(digits.length === 10 || (digits.length === 11 && digits.startsWith("1")))) next.phone = "Please enter a valid US phone number.";
      if (!values.consent) next.consent = "Please confirm that we may contact you about this request.";
    }
    setErrors(next);
    if (Object.keys(next).length) {
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus());
      return false;
    }
    return true;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (step === 1 && values.propertyType && !(eligiblePropertyTypes as readonly string[]).includes(values.propertyType)) {
      setIneligible(true);
      return;
    }
    if (!validate()) return;
    if (step < 2) {
      setStep(step + 1);
      requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: true }));
      return;
    }
    setSubmitError("");
    const params = new URLSearchParams(window.location.search);
    const id = requestId || crypto.randomUUID();
    const utm = Object.fromEntries(["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"].map(key => [key, (params.get(key) || "").slice(0, 500)]));
    setIsPending(true);
    try {
      const response = await fetch("/api/submit-cash-offer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          streetAddress: values.streetAddress.trim(), city: values.city.trim(), state: "CA", zipCode: values.zipCode,
          propertyType: values.propertyType, propertyCondition: values.propertyCondition, timeline: values.timeline,
          reasonSelling: values.reasonSelling, lotSize: values.lotSize, isHomeowner: values.isHomeowner === "yes",
          firstName: values.firstName.trim(), phone: values.phone, consent: true, requestId: id,
          website: honeypotRef.current?.value || "", utm, ...metaBrowserIds(), sourceUrl: window.location.href,
        }),
      });
      const result = await response.json().catch(() => ({ success: false }));
      if (response.ok && result.success) {
        trackPixel("Lead", { content_name: "Cash Offer" }, id);
        setSubmitted(true);
        requestAnimationFrame(() => headingRef.current?.focus());
      } else if (response.status === 429) {
        setSubmitError("Too many attempts. Please wait a few minutes and try again.");
      } else {
        setSubmitError("We couldn’t send your request. Please try again. Your answers are still here.");
      }
    } catch {
      setSubmitError("We couldn’t send your request. Please check your connection and try again. Your answers are still here.");
    } finally {
      setIsPending(false);
    }
  }

  function input(field: "streetAddress" | "city" | "zipCode" | "firstName" | "phone", label: string, placeholder: string, icon?: "home" | "phone") {
    return <div className="form-field"><label htmlFor={field}>{label} <span className="required-star">*</span></label><div className={`input-wrap ${icon ? "has-icon" : ""}`}>{icon === "home" && <MapPin size={17} aria-hidden="true" />}{icon === "phone" && <Phone size={17} aria-hidden="true" />}<input ref={field === "streetAddress" ? addressInputRef : undefined} id={field} name={field} value={values[field]} onChange={e => update(field, e.target.value)} placeholder={placeholder} autoComplete={{ streetAddress: "street-address", city: "address-level2", zipCode: "postal-code", firstName: "given-name", phone: "tel" }[field]} maxLength={{ streetAddress: 200, city: 100, zipCode: 5, firstName: 80, phone: 25 }[field]} type={field === "phone" ? "tel" : "text"} inputMode={field === "zipCode" ? "numeric" : field === "phone" ? "tel" : "text"} aria-invalid={!!errors[field]} aria-describedby={errors[field] ? `${field}-error` : undefined} /></div>{errors[field] && <p className="field-error" id={`${field}-error`}>{errors[field]}</p>}</div>;
  }

  function select(field: "propertyType" | "propertyCondition" | "timeline" | "reasonSelling" | "lotSize", label: string, options: readonly string[]) {
    return <div className="form-field"><label htmlFor={field}>{label} <span className="required-star">*</span></label><div className="select-wrap"><select id={field} name={field} value={values[field]} onChange={e => update(field, e.target.value)} aria-invalid={!!errors[field]} aria-describedby={errors[field] ? `${field}-error` : undefined}><option value="" disabled>Select an option</option>{options.map(option => <option key={option} value={option}>{option}</option>)}</select><ChevronDown size={16} aria-hidden="true" /></div>{errors[field] && <p className="field-error" id={`${field}-error`}>{errors[field]}</p>}</div>;
  }

  function yesNo(field: "isHomeowner", label: string) {
    return <fieldset className="form-field choice-field"><legend>{label} <span className="required-star">*</span></legend><div className="binary-options">{["yes", "no"].map(answer => <label className={values[field] === answer ? "is-selected" : ""} key={answer}><input type="radio" name={field} value={answer} checked={values[field] === answer} onChange={() => update(field, answer)} aria-invalid={!!errors[field]} aria-describedby={errors[field] ? `${field}-error` : undefined} /><span>{answer === "yes" ? "Yes" : "No"}</span>{values[field] === answer && <Check size={14} />}</label>)}</div>{errors[field] && <p className="field-error" id={`${field}-error`}>{errors[field]}</p>}</fieldset>;
  }

  if (ineligible) return <div id="cash-offer-form" className="offer-card" tabIndex={-1}>
    <div className="success-state" role="status"><div className="success-icon"><CheckCircle2 size={34} strokeWidth={1.5} /></div><p className="eyebrow">Thank you for your interest</p><h2 ref={headingRef} tabIndex={-1}>We appreciate you reaching out.</h2><p>We’re currently only looking to purchase single-family homes and condos, so we’re unable to move forward with this property.</p><small>Thank you for considering us, and we wish you the best with your property.</small></div>
  </div>;

  return <div id="cash-offer-form" className="offer-card" tabIndex={-1}>
    {submitted ? <div className="success-state" role="status"><div className="success-icon"><CheckCircle2 size={34} strokeWidth={1.5} /></div><p className="eyebrow">Request received</p><h2 ref={headingRef} tabIndex={-1}>Thank you, {values.firstName}.</h2><p>Your property details have been sent to Alexander. The next step is a review of your home and a conversation about your options.</p><div className="success-summary"><Home size={16} /><span>{values.streetAddress}, {values.city}, CA {values.zipCode}</span></div><small>Submitting a request does not commit you to selling. Any offer and its terms will be provided in writing.</small></div> : <>
      <div className="form-progress" aria-label={`Step ${step + 1} of 3`}><span className={step === 0 ? "active" : "complete"}>{step > 0 ? <Check size={12} /> : <span>1</span>}<span>Your property</span></span><i /><span className={step === 1 ? "active" : step > 1 ? "complete" : ""}>{step > 1 ? <Check size={12} /> : <span>2</span>}<span>The details</span></span><i /><span className={step === 2 ? "active" : ""}><span>3</span><span>Your offer</span></span></div>
      <form ref={formRef} onSubmit={handleSubmit} noValidate>
        <div className="form-title-row"><h2 ref={headingRef} tabIndex={-1}>{headings[step]}</h2><span className="step-count">0{step + 1} / 03</span></div><p className="form-subtitle">{subtitles[step]}</p>
        <div className="form-fields" key={step}>
          {step === 0 && <>{input("streetAddress", "Property address", "Enter your street address", "home")}<div className="address-row">{input("city", "City", "e.g. Irvine")}<div className="form-field state-field"><label htmlFor="state">State</label><input id="state" value="CA" readOnly autoComplete="address-level1" aria-label="State: California" /></div>{input("zipCode", "ZIP code", "92618")}</div></>}
          {step === 1 && <><div className="form-two-col">{select("propertyType", "Property type", propertyTypes)}{select("propertyCondition", "Property condition", conditions)}</div><div className="form-two-col">{select("timeline", "When would you like to sell?", timelines)}{select("reasonSelling", "Main reason for selling", reasons)}</div>{select("lotSize", "Approximately how large is your lot?", lotSizes)}{yesNo("isHomeowner", "Are you the homeowner or authorized to sell?")}</>}
          {step === 2 && <><div className="form-two-col">{input("firstName", "First name", "Your first name")}{input("phone", "Phone number", "(949) 555-0123", "phone")}</div><div className="request-summary"><Home size={16} /><span>{values.streetAddress}, {values.city}, CA {values.zipCode}</span><button type="button" onClick={() => setStep(0)} aria-label="Edit your property address">Edit</button></div><label className="consent-label"><input type="checkbox" checked={values.consent} onChange={e => update("consent", e.target.checked)} aria-invalid={!!errors.consent} aria-describedby={errors.consent ? "consent-error" : undefined} /><span>I agree to be contacted about this cash-offer request and have read the <a href="https://alexander-madrigal.househuntingcoach.com/seller-privacy-policy" target="_blank" rel="noopener noreferrer">Privacy Policy</a> and <a href="https://alexander-madrigal.househuntingcoach.com/seller-terms" target="_blank" rel="noopener noreferrer">Terms &amp; Conditions</a>.</span></label>{errors.consent && <p className="field-error" id="consent-error">{errors.consent}</p>}</>}
        </div>
        <div className="honeypot" aria-hidden="true"><label htmlFor="website">Website</label><input ref={honeypotRef} name="website" id="website" tabIndex={-1} autoComplete="off" /></div>
        {submitError && <p className="submit-error" role="alert">{submitError}</p>}
        <div className="form-actions">{step > 0 && <button type="button" className="back-button" onClick={() => { setStep(step - 1); setErrors({}); setSubmitError(""); }} disabled={isPending}><ArrowLeft size={16} /> Back</button>}<button className="primary-button" type="submit" disabled={isPending}>{isPending ? <><Loader2 className="spinner" size={18} /> Saving your request…</> : <>{step < 2 ? "Continue" : "Get My Cash Offer"}<ArrowRight size={18} /></>}</button></div>
        <p className="form-privacy"><LockKeyhole size={12} /> Your information is private and secure<span className="privacy-divider">·</span><span>No obligation</span></p>
      </form>
    </>}
  </div>;
}
