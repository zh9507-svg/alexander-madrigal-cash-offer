import { useEffect, useState } from "react";
import { ArrowRight, BadgeCheck, CalendarDays, Check, Clock3, FileText, Hammer, Home as HomeIcon, KeyRound, LockKeyhole, Percent, ShieldCheck, DollarSign } from "lucide-react";
import CashOfferForm from "@/components/CashOfferForm";
import SiteFooter from "@/components/SiteFooter";
import { comparisons, steps } from "@/lib/content";

const rowIcons = { clock: Clock3, calendar: CalendarDays, hammer: Hammer, home: HomeIcon, percent: Percent, dollar: DollarSign, shield: ShieldCheck, check: FileText };
const stepIcons = [HomeIcon, FileText, KeyRound];

export default function Home() {
  const [showMobileCta, setShowMobileCta] = useState(false);

  useEffect(() => {
    const form = document.getElementById("cash-offer-form");
    if (!form) return;
    const observer = new IntersectionObserver(([entry]) => {
      setShowMobileCta(!entry.isIntersecting && entry.boundingClientRect.bottom < 0);
    }, { threshold: 0 });
    observer.observe(form);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="landing-page">
      <a className="skip-link" href="#main">Skip to content</a>
      <main id="main">
        <section className="hero page-width" id="top" aria-labelledby="hero-title">
          <div className="location-label"><span className="location-dot" /> Orange County &amp; Inland Empire Homeowners</div>
          <h1 id="hero-title">Get a Cash Offer in <span className="blue-text">24 Hours.</span><br className="desktop-break" /> Close on Your Timeline.</h1>
          <p className="hero-description">A simpler way to sell your home. On your terms.</p>
          <div className="hero-benefits" aria-label="Cash offer benefits">
            <span><Check size={15} /> No repairs.</span><span><Check size={15} /> No showings.</span><span><Check size={15} /> No commissions.</span>
          </div>
          <CashOfferForm />
          <p className="reassurance"><ShieldCheck size={14} /> Free. No obligation. No pressure.</p>
        </section>

        <section className="process-section page-width" aria-labelledby="process-title">
          <div className="section-heading"><p className="eyebrow">Straightforward from start to finish</p><h2 id="process-title">How It Works</h2><p>Three simple steps. A timeline that works for you.</p></div>
          <div className="steps-grid">
            {steps.map((step, index) => {
              const Icon = stepIcons[index];
              return <article className="step-card" key={step.title}>
                <div className="step-top"><span className="step-number">{String(index + 1).padStart(2, "0")}</span><Icon size={27} strokeWidth={1.35} aria-hidden="true" /></div>
                <h3>{step.title}</h3><p>{step.description}</p>
              </article>;
            })}
          </div>
        </section>

        <section className="comparison-section page-width" aria-labelledby="comparison-title">
          <div className="section-heading"><p className="eyebrow">Know your options</p><h2 id="comparison-title">Cash Offer vs. Traditional Listing</h2><p>The same home. Two different ways to sell.</p></div>
          <div className="comparison-wrap">
            <table className="comparison-table">
              <caption className="sr-only">A general comparison of cash offers and traditional real estate listings. Actual terms vary by property and buyer.</caption>
              <thead><tr><th scope="col" className="feature-heading">What to expect</th><th scope="col" className="cash-heading"><span><BadgeCheck size={18} /> Cash Offer</span><small>A more direct path</small></th><th scope="col">Traditional Listing<small>The market route</small></th></tr></thead>
              <tbody>{comparisons.map(row => {
                const Icon = rowIcons[row.icon as keyof typeof rowIcons];
                return <tr key={row.label}><th scope="row"><span><Icon size={16} aria-hidden="true" />{row.label}</span></th><td className="cash-cell"><span><Check size={15} aria-hidden="true" />{row.cash}</span></td><td>{row.traditional}</td></tr>;
              })}</tbody>
            </table>
          </div>
          <aside className="options-note"><div className="note-icon"><FileText size={21} strokeWidth={1.5} /></div><p><strong>Not sure if a cash offer is the right fit?</strong> No problem. When you connect, Alexander Madrigal presents a cash offer and a traditional listing net sheet side by side so you can see which option leaves more money in your pocket. <span>No pressure. Just math.</span></p></aside>
        </section>

        <section className="bottom-cta page-width" aria-labelledby="cta-title">
          <div className="cta-panel"><div className="cta-copy"><p className="eyebrow">Your home. Your next chapter.</p><h2 id="cta-title">Ready to See Your Cash Offer?</h2><p>No obligation. No pressure. Just your options, clearly laid out.</p></div><a className="primary-button" href="#cash-offer-form">Get My Cash Offer <ArrowRight size={18} /></a><span className="cta-micro"><LockKeyhole size={12} /> Your information stays private</span></div>
        </section>
      </main>
      <SiteFooter />
      <div className={`mobile-cta ${showMobileCta ? "is-visible" : ""}`} aria-hidden={!showMobileCta}><a href="#cash-offer-form" className="primary-button" tabIndex={showMobileCta ? 0 : -1}>Get My Cash Offer <ArrowRight size={18} /></a></div>
    </div>
  );
}
