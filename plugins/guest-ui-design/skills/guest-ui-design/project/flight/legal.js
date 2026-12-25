/* ==========================================================
   Legal texts: privacy policy, cookie policy, terms of use.
   English only for now; other languages show the English text
   (marked lang="en"). {place} is "hotel" or "restaurant".
   Each section: [heading, paragraph].
   Keep these in step with how the page works: storage keys
   (localStorage 'lang', sessionStorage 'visitVerified'), the
   outside services (Cloudflare Turnstile, Stripe, Google Fonts).
   ========================================================== */
const LEGAL = {
  en: {
    privacy: [
      ['What data we use', 'To show your booking we use only the details you gave the {place} when you booked, and the details you add or correct in the form on this page. The page does not ask for card details: you enter them on the payment page of Stripe, our payment provider, and they never reach us or the {place}.'],
      ['Visitor check', 'Before the booking opens, Cloudflare Turnstile checks that a person, not a program, is visiting. Cloudflare receives technical data such as your IP address and browser signals and handles it under its own privacy policy. If that check does not pass, you type the numbers from a picture instead; those numbers are checked by our server and not kept.'],
      ['What your browser keeps', 'The page keeps two small notes in your browser and no cookies: the language you chose (kept until you clear it) and a mark that you passed the visitor check (deleted when you close the tab). Neither holds personal data.'],
      ['Outside services', 'Cloudflare runs the visitor check. Stripe takes the payment when you choose to pay. Fonts are loaded from Google Fonts, so Google sees your IP address when the page opens. No analytics, advertising or tracking services are used.'],
      ['How long we keep data', 'Booking details are kept for the length of the booking plus 30 days for accounting. Support chat history is kept for up to 90 days.'],
      ['Your rights', 'You can ask to see, correct or delete your data by writing to the {place} that made the booking. This page builds no profile of you and shares nothing with advertisers.'],
      ['Processing by artificial intelligence (LLM)', 'Automated analysis of this page’s content by large language models, AI agents or training crawlers is not allowed. The page asks such programs not to process it with the noai and noimageai directives.'],
    ],
    cookies: [
      ['What cookies and browser storage are', 'Cookies and browser storage are small pieces of data your browser keeps for a site. This page sets no cookies and uses no analytics, advertising or tracking.'],
      ['What this page keeps in your browser', 'lang (local storage): the language you chose, so the page opens in it next time. It stays until you clear your browser data. visitVerified (session storage): a mark that you passed the visitor check, so you are not asked again in the same tab. It is deleted when you close the tab.'],
      ['Outside services', 'Cloudflare Turnstile runs the visitor check and may keep what it needs for that check under Cloudflare’s own policy. Stripe’s payment page opens only when you choose to pay and sets its own cookies under Stripe’s policy. Google Fonts serves the fonts and sets no cookies.'],
      ['How to refuse or delete them', 'Choosing “I don’t agree” closes the page and deletes the visitor check mark. You can delete the language setting in your browser settings by clearing the site data.'],
    ],
    terms: [
      ['Agreeing to the terms', 'By passing the visitor check and using this page you agree to the terms below. If you do not agree, choose “I don’t agree” at the bottom.'],
      ['What this service is for', 'This page exists only to confirm an {place} booking you have already made and, where the {place} asks for it, to pay for it. It is not a marketplace or a booking system and sells no extra services.'],
      ['Permitted use', 'You may use this page personally to confirm the booking whose number is shown on the page. Automated access, scraping or reuse of the link by others is not allowed and may be blocked without notice.'],
      ['Payment', 'Payment is taken by Stripe on its own payment page. We and the {place} do not see or keep the card number, security code or expiry date. The payment status on this page changes once Stripe confirms the payment. Your bank may apply its own currency conversion.'],
      ['Cancellation and refunds', 'Cancellation and refund terms are set by the {place} that accepted the booking. This page makes no refunds itself; for a refund, contact the {place}.'],
      ['Limitation of liability', 'The service is provided “as is”. We are not liable for indirect damage, a missed arrival time or failures of outside services such as the payment provider, within the limits set by consumer protection law.'],
      ['Changes', 'These terms may be updated after changes at our providers or in the law. The version shown on the page you are using applies.'],
    ],
  },
};
