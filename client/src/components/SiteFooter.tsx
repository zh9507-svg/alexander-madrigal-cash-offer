export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div className="footer-brand">
          <div className="footer-wordmark">Alexander Madrigal</div>
          <div className="footer-affiliation">Sotheby&apos;s International Realty Inc</div>
        </div>

        <div className="footer-details">
          <p>9665 Wilshire Blvd Ste 400, Beverly Hills, CA 90212</p>
          <p>California DRE License #01897853</p>
          <p>© 2026 Alexander Madrigal</p>
          <img
            src="https://media.househuntingcoach.com/production/_global/equal_housing_logo/equal-housing-white/v1-a295d53b3a396b46ea95e28a8166f152110ace150f57de35f2bf3c9629a43d09.png"
            alt="Equal Housing Opportunity"
            width={30}
            height={30}
            loading="lazy"
          />
        </div>

        <nav className="footer-links" aria-label="Legal links">
          <a href="https://alexander-madrigal.househuntingcoach.com/seller-privacy-policy">
            Privacy Policy
          </a>
          <a href="https://alexander-madrigal.househuntingcoach.com/seller-terms">Terms &amp; Conditions</a>
        </nav>

        <div className="footer-legal">
          <p>
            This site is for educational purposes only and does not constitute legal, financial, or real estate advice. By using this site, you agree to our Privacy Policy and Terms &amp; Conditions. We respect your privacy and will never sell your information.
          </p>
          <p>
            Cash offer amounts vary by property condition, location, and current market data. All figures are provided in writing before you sign anything. Nothing on this page is an offer to purchase until presented in writing and signed by both parties.
          </p>
          <p>
            Comparisons on this page are general. Your actual costs, timeline and net proceeds depend on your property, your loan payoff and the terms you accept. Nothing here is a promise of a specific price, timeline or outcome.
          </p>
          <p>
            Alexander Madrigal is a licensed real estate agent with Sotheby&apos;s International Realty Inc. Alexander Madrigal is not the buyer. Cash offers come from third-party cash buyers; offer amounts and terms vary by property and are confirmed in writing before you sign. Listing figures are estimates. If your home is currently listed with another agent, this is not a solicitation of that listing. All real estate services are offered in compliance with federal, state, and local fair housing laws.
          </p>
          <p>
            This site is not part of the Facebook website or Meta Platforms, Inc. Additionally, this site is not endorsed by Meta in any way. FACEBOOK is a trademark of Meta Platforms, Inc.
          </p>
        </div>
      </div>
    </footer>
  );
}
