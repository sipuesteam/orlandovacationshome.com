/*
 * OrlandoVacationsHome.com — affiliate link registry (ONE config file).
 *
 * HOW TO GO LIVE (after program approval only):
 *   1. Paste the APPROVED tracking link for each program between the quotes.
 *      - vrbo:        Expedia Group Travel Creator / affiliate link for Vrbo
 *                     (or Travelpayouts Vrbo link if that route is chosen).
 *      - booking:     CJ Affiliate deep link for Booking.com
 *                     (or Travelpayouts Booking.com link if that route is chosen).
 *      - expedia:     Expedia Group link for Expedia hotels (optional).
 *      - attractions: GetYourGuide / Viator link via Travelpayouts.
 *      - cars:        Booking.com car-rental affiliate link (via CJ/Travelpayouts).
 *      - transfers:   Booking.com airport-taxi/transfer affiliate link.
 *   2. SEARCH TEMPLATES: paste an approved deep-link template containing
 *      {destination} {checkin} {checkout} {adults} {children} {childAges}
 *      {bedrooms} placeholders. The search form substitutes URL-encoded
 *      values, except {childAges} which keeps literal commas between ages
 *      (e.g. children={childAges} -> children=10,7 — the format Vrbo
 *      requires; a plain child count is silently dropped by Vrbo,
 *      verified live 2026-12-13). {children} remains the child count.
 *      If a template is empty, the form uses the public fallback search URL.
 *      Plain tracking links above are NEVER given extra parameters —
 *      appending params could break tracking attribution.
 *   3. Leave a value as '' while unapproved — buttons fall back to the
 *      partner's plain homepage (no commission, no broken links).
 *   4. Never paste passwords, tax IDs, or payout details here. Affiliate
 *      tracking IDs are public by design; credentials are not.
 *   5. After pasting, redeploy and click every button once to verify.
 */
window.AFFILIATE_LINKS = {
  vrbo: '',
  booking: '',
  expedia: '',
  attractions: '',
  cars: '',
  transfers: ''
};

/* Approved deep-link templates for the search form (placeholders above). */
window.AFFILIATE_SEARCH_TEMPLATES = {
  vrbo: '',
  booking: ''
};

/* Plain-homepage fallbacks used until approved tracking links are inserted. */
window.AFFILIATE_FALLBACKS = {
  vrbo: 'https://www.vrbo.com/',
  booking: 'https://www.booking.com/',
  expedia: '',
  attractions: 'https://www.getyourguide.com/',
  cars: 'https://www.booking.com/',
  transfers: 'https://www.booking.com/'
};

/*
 * Site config (Round 4): analytics stays OFF while analyticsId is ''.
 * Setting an ID alone loads nothing: app.js shows a consent banner first
 * and only marks analytics allowed after the visitor accepts. The owner
 * must add the chosen provider snippet at the marked hook in app.js and
 * update privacy.html BEFORE setting an ID. No tracker is pre-wired.
 */
window.SITE_CONFIG = {
  analyticsId: ''
};
