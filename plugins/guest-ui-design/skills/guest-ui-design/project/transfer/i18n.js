/* ==========================================================
   Translations. Every visible string lives here, never in markup.
   HTML: data-i18n="key", data-i18n-placeholder, data-i18n-aria.
   JS:   t('key', { var }) and tp('key', n) for plurals.
   ========================================================== */
const MESSAGES = {
  en: {
    locale: 'en-GB',
    'brand.name': 'Guest portal',
    'topbar.language': 'Language',
    'topbar.currency': 'Currency',
    'price.charged': 'Charged in {code}: {amount}',
    'support.open': 'Open support chat',
    'support.sub': 'We usually reply within a few minutes',
    'support.placeholder': 'Write a message…',
    'support.greeting': 'Hi! How can we help with your reservation?',
    'support.autoReply': 'Thanks, we’ve got your message. An agent will reply here shortly.',
    'support.hotelLabel': 'The hotel',
    'support.agent': 'Support',
    'paymethod.card': 'Card',
    'paymethod.title': 'How do you want to reserve?',
    'pay.paidNote': 'Paid online: {amount}',
    'btn.requestChanges': 'Request changes',
    'btn.downloadPdf': 'Download PDF',
    'pdf.nights': "Nights",
    'pdf.total': "Total",
    'pdf.issued': "Issued on {date}",
    'pdf.file': "Booking confirmation",
    'changes.title': "What changed",
    'changes.text': "These changes are already in your reservation.",
    'changes.note': "Your request",
    'cancel.sureTitle': "Are you sure you want to cancel?",
    'cancel.sureText': "This can’t be undone. To stay here on these dates, you’d need to book again, and the price may be different.",
    'cancel.back': "Go back",
    'cancel.sureBtn': "Yes, cancel reservation",
    'cancel.hotel': "Property",
    'cancel.dates': "Dates",
    'toast.pdfFailed': "Couldn’t create the PDF. Try again.",
    'btn.reinstate': "Restore reservation",
    'reinstate.title': "Choose dates to restore your stay",
    'toast.reinstated': "Reservation restored. The hotel will confirm it",
    'support.demo': "Good news: early check-in from 12:00 is available on your arrival day.",
    'pay.interrupted': "The transaction was interrupted. You can use a different method or try again.",
    'pay.declined': "Your transaction was declined. Please try using a different payment method.",
    'pay.minDeposit': "The minimum deposit amount is {amount}. This held amount will be returned upon check-out.",
    'pay.split': "The payment amount exceeds the maximum transaction limit of {amount} for this method. The payment will be split into several parts.",
    'pay.done': "Your payment was successful.",
    'pay.doneEmail': "You’ll receive a confirmation email at the address you provided. For a refund if you cancel, contact us using the details in that email.",
    'pay.depositLabel': "Deposit",
    'table.status.awaiting.title': "Please confirm your table",
    'table.status.confirmed.title': "Your table is confirmed",
    'table.status.change.title': "Your request is with the restaurant",
    'table.visit.date': "Date",
    'table.visit.time': "Time",
    'table.visit.guests': "Guests",
    'table.guests': {one: "{n} guest",other: "{n} guests"},
    'table.guests.less': "Fewer guests",
    'table.guests.max': "Up to {count} guests can book online. For a larger group, contact the restaurant.",
    'table.guests.more': "More guests",
    'table.billNote': "The deposit comes off your bill at the restaurant.",
    'table.price.total': "Deposit",
    'table.pdf.total': "Deposit",
    'table.pdf.file': "Table reservation",
    'table.form.requests': "Allergies, occasion or other requests",
    'table.cancel.text': "{hotel} will be notified right away. The restaurant’s cancellation terms still apply.",
    'table.cancel.hotel': "Restaurant",
    'table.cancel.dates': "Date and time",
    'table.cancel.sureText': "This can’t be undone. To dine here at this time, you’d need to book again, and the table may no longer be free.",
    'table.cancel.r2': "I booked another restaurant",
    'table.cancel.r7': "My trip was cancelled",
    'table.cancel.r9': "The occasion was cancelled",
    'table.cancel.r10': "Concerns about the restaurant",
    'table.reinstate.title': "Choose a date and time to restore your reservation",
    'table.toast.reinstated': "Reservation restored. The restaurant will confirm it",
    'table.support.demo': "Good news: we’ve set aside a window table for you.",
    'table.pay.minDeposit': "The minimum deposit amount is {amount}. This held amount will be returned after your visit.",
    'table.error.date': "Choose a date.",
    'table.error.time': "Choose a time.",
    'table.error.guests': "Choose the number of guests.",
    'table.time.morning': "Morning",
    'table.time.day': "Afternoon",
    'table.time.evening': "Evening",
    'table.time.night': "Night",
    'table.visit.pickGuests': "How many guests?",
    'table.visit.pickTime': "Choose a time",
    'error.contact': "Enter an email or a phone number.",
    'table.error.noChange': "Change the date, time or number of guests, or describe what you’d like to change.",
    'gateway.recommended': 'Recommended',
    'paymethod.apple': 'Apple Pay',
    'paymethod.google': 'Google Pay',
    'gateway.label': 'Pay with',
    'gateway.international': 'International',
    'gateway.backup': 'Backup',
    'gateway.european': 'European',
    'gateway.international.hint': 'Cards issued anywhere in the world.',
    'gateway.backup.hint': 'Use this if another option didn’t go through.',
    'gateway.european.hint': 'Lower bank fees for cards issued in Europe.',
    'btn.confirmShort': 'Next',
    'error.reasonText': 'Write the reason, or choose another one.',
    'status.applied': 'Changes applied',
    'lang.title': 'Select language',
    'cal.prev': 'Previous month',
    'cal.next': 'Next month',
    'cal.until': "Bookings are open until {date}.",
    'cal.maxNights': "A stay can be up to {nights}.",
    'change.price': 'New total for {nights}: {amount}',
    'change.apply': 'Apply changes',
    'toast.changeApplied': 'Changes applied',
    'row.copyId': 'Copy booking ID {id}',
    'pay.title': 'Deposit payment',
    'pay.sub': '{amount} · booking {id}',
    'toast.paid': 'Deposit paid. Reservation confirmed',
    'topbar.currencyName': 'Prices in {code}',
    'support.attach': 'Attach a file',
    'support.file': 'File: {name}',
    'details.title': 'Your details',
    'form.email': 'Email',
    'form.firstName': 'First name',
    'form.lastName': 'Last name',
    'form.country': 'Country/Region',
    'form.phone': 'Phone',
    'form.dialCode': 'Country code',
    'form.who': 'Who is the reservation for?',
    'form.whoSelf': 'I’m the main guest',
    'form.whoOther': 'Someone else',
    'form.guestFirstName': 'Guest first name',
    'form.guestLastName': 'Guest last name',
    'form.requests': 'Special requests',
    'form.optional': '(optional)',
    'error.required': 'Fill in this field.',
    'error.phoneNumber': 'Enter the phone number without the country code.',
    'error.country': 'Choose a country or region.',
    'cancel.text': '{hotel} will be notified right away. The cancellation terms of your booking still apply.',

    'status.awaiting': 'Awaiting confirmation',
    'status.awaiting.title': 'Please confirm your stay',
    'status.confirmed': 'Confirmed',
    'status.confirmed.title': 'Your stay is confirmed',
    'status.change': 'Change requested',
    'status.change.title': 'Your request is with the hotel',
    'status.cancelled': 'Cancelled',
    'status.cancelled.title': 'Your reservation is cancelled',

    'hotel.maps': 'Open in maps',
    'hotel.stars': '{n}-star hotel',
    'hotel.photo': '{name}, main photo',
    'rating.10': 'Exceptional',
    'rating.9': 'Excellent',
    'rating.8': 'Very good',
    'rating.7': 'Good',
    'rating.0': 'Pleasant',
    reviews: { one: '{n} review', other: '{n} reviews' },
    nights: { one: '{n} night', other: '{n} nights' },

    'stay.checkIn': 'Check-in',
    'stay.checkOut': 'Check-out',

    'price.total': 'Total for {nights}',
    'method.prepayment': 'Prepayment online',
    'method.full': 'Full payment online',
    'method.at_property': 'Pay at the property',

    'btn.confirm': 'Next step',
    'btn.confirming': 'Confirming…',
    'btn.pay': 'Pay {amount}',
    'btn.goPay': 'Go to payment',
    'btn.change': 'Request changes',
    'btn.cancel': 'Cancel reservation',

    'details.reservation': 'Reservation details',
    'details.contacts': 'Contact details',
    'row.id': 'Booking ID',
    'row.name': 'Name',
    'row.guest': 'Guest',
    'row.guestPhone': 'Guest phone',
    'row.source': 'Booked on',
    'row.phone': 'Phone',
    'row.email': 'Email',
    'row.comment': 'Comment',

    'guest.someoneElse': 'Booking for someone else?',
    'guest.self': 'I’m staying',
    'guest.other': 'Someone else',
    'guest.firstName': 'Guest first name',
    'guest.lastName': 'Guest last name',
    'guest.phone': 'Guest phone (optional)',
    'guest.hint': 'The hotel checks the guest’s ID at check-in, so use the name from their passport.',

    'common.edit': 'Edit',
    'common.change': 'Change',
    'common.add': 'Add',
    'common.copy': 'Copy',
    'common.save': 'Save',
    'common.discard': 'Cancel',
    'common.close': 'Close',
    'common.notProvided': 'Not provided',

    'comment.placeholder': 'For example, we arrive around 22:00',

    'error.phone': 'Enter a phone number with the country code, for example +34 612 345 678.',
    'error.email': 'Enter an email address, for example name@example.com.',
    'error.emailChars': "Use only Latin letters, digits, dots, hyphens and underscores.",
    'error.emailTypo': "Did you mean {email}?",
    'error.name': "Use letters only, without digits or symbols.",
    'error.nameOdd': "This name looks incorrect. Check the spelling.",
    'error.phoneLength': "Check the number: it should have {min} to {max} digits.",
    'gate.title': "Verify your visit",
    'gate.text': "A quick check before we open your booking.",
    'unavailable.title': "Page unavailable",
    'unavailable.body': "We are currently performing scheduled maintenance on our systems. Our team is working to restore full service as soon as possible. Please try again in a few minutes. We apologize for any inconvenience.",
    'gate.continue': "Continue",
    'gate.checking': "Checking…",
    'gate.codeText': "We couldn’t check you automatically. Type the numbers from the picture.",
    'gate.codeLabel': "Numbers from the picture",
    'gate.picture': "Picture with numbers to type",
    'gate.newCode': "Show other numbers",
    'gate.verify': "Verify",
    'gate.empty': "Type the numbers from the picture.",
    'gate.wrong': "The numbers didn’t match. Try these new ones.",
    'legal.privacy': "Privacy policy",
    'legal.terms': "Terms of use",
    'legal.cookies': "Cookie policy",
    'legal.decline': "I don’t agree",
    'error.guestName': 'Enter the guest’s first and last name.',
    'error.dates': 'Check-out must be after check-in.',
    'error.noChange': 'Change the dates or describe what you’d like to change.',
    'error.message': 'Write what went wrong.',

    'cancel.title': 'Cancel this reservation?',
    'cancel.textOta': '{hotel} will be notified right away. The cancellation terms of your booking on {channel} still apply.',
    'cancel.textDirect': '{hotel} will be notified right away. The hotel’s cancellation terms still apply.',
    'cancel.reason': 'Reason (optional)',
    'cancel.choose': 'Choose a reason',
    'cancel.r1': 'My plans changed',
    'cancel.r2': 'I found another place to stay',
    'cancel.r3': 'I booked by mistake',
    'cancel.r4': 'Other',
    'cancel.r5': 'I found a better price',
    'cancel.r6': 'I made a duplicate booking',
    'cancel.r7': 'Travel restrictions or visa issues',
    'cancel.r8': 'Illness or a family emergency',
    'cancel.r9': 'The event I was travelling for was cancelled',
    'cancel.r10': 'Concerns about the property',
    'cancel.otherLabel': 'Tell us the reason',
    'cancel.keep': 'Keep reservation',

    'change.text': 'The hotel reviews every request and replies by email. Your reservation stays as it is until they accept.',
    'change.note': 'Anything else to change?',
    'change.placeholder': 'For example, a different room type',
    'change.send': 'Send request',

    'support.title': 'Help',
    'support.hotel': 'Contact the hotel',
    'support.tech': 'Technical support',
    'support.techText': 'Something not working on this page? Write to us and we’ll reply by email.',
    'support.message': 'Your message',
    'support.send': 'Send message',

    'toast.confirmed': 'Reservation confirmed',
    'toast.cancelled': 'Reservation cancelled',
    'toast.changeSent': 'Change request sent',
    'toast.copied': 'Booking ID copied',
    'toast.copyFailed': 'Copy failed. Select the ID and copy it manually.',
    'toast.saved': 'Saved',
    /* Transfer page */
    "transfer.from": "From",
    "transfer.to": "To",
    "transfer.pickup": "Pickup",
    "transfer.flight": "Flight",
    "transfer.passengers": "Passengers",
    "transfer.luggage": "Luggage",
    "transfer.vehicle": "Vehicle class",
    "transfer.economy": "Economy",
    "transfer.comfort": "Comfort",
    "transfer.minivan": "Minivan",
    "transfer.recommended": "Recommended",
    "transfer.priceLabel": "Total",
    "transfer.capacity": "Up to {seats} passengers, {bags} bags",
    "transfer.km": "{n} km",
    "transfer.routeLabel": "Route",
    "transfer.cancelText": "The driver will be notified right away. The cancellation terms of your transfer still apply.",
    "transfer.status.awaiting.title": "Please confirm your transfer",
    "transfer.status.confirmed.title": "Your transfer is confirmed",
    "transfer.status.change.title": "Your request is with the driver",
    "transfer.status.cancelled.title": "Your transfer is cancelled",
    "transfer.cancel.title": "Cancel this transfer?",
    "transfer.cancel.sureText": "This can’t be undone. To book this transfer again, you’d use the same link, and the price may be different.",
    "transfer.reinstate.title": "Choose a new pickup time to restore your transfer",
    "transfer.toast.reinstated": "Transfer restored. The driver will confirm it",
    "transfer.toast.paid": "Paid. Transfer confirmed",
    "transfer.support.demo": "Your driver will meet you in the arrivals hall with a name sign.",
    "transfer.paymethod.title": "How do you want to pay?",
    "transfer.pdf.file": "Transfer confirmation",
    "transfer.pax": { one: "{n} passenger", other: "{n} passengers" },
    "transfer.bags": { one: "{n} bag", other: "{n} bags" },
    "transfer.visit.time": "Time",
    "transfer.visit.pickTime": "Choose a time",
    "transfer.time.morning": "Morning",
    "transfer.time.day": "Afternoon",
    "transfer.time.evening": "Evening",
    "transfer.time.night": "Night",
    "transfer.error.date": "Choose a date.",
    "transfer.error.time": "Choose a time.",
    "transfer.error.noChange": "Change the pickup date or time, or describe what you’d like to change.",
    "transfer.btn.cancel": "Cancel transfer",
    "transfer.pickWhen": "Choose pickup",
    "transfer.pickPax": "Add passengers",
    "transfer.paxLess": "Fewer passengers",
    "transfer.paxMore": "More passengers",
    "transfer.paxMax": "Up to {count} passengers can be booked online.",
    "transfer.bagsLess": "Less luggage",
    "transfer.bagsMore": "More luggage",
    "transfer.bagsMax": "Up to {count} bags can be booked online.",
    "transfer.pickupDate": "Pickup date",
    "transfer.pickupTime": "Pickup time",
    "transfer.pickDate": "Choose a date",
    "transfer.error.pax": "Add the number of passengers.",
    // The words of a transfer where the shared texts speak of a hotel reservation
    "transfer.pay.minDeposit": "The minimum deposit amount is {amount}. It is returned once your trip is completed and paid for, or the trip cost is deducted from it.",
    "transfer.form.whoSelf": "I’m the passenger",
    "transfer.form.guestFirstName": "Passenger first name",
    "transfer.form.guestLastName": "Passenger last name",
    "transfer.error.guestName": "Enter the passenger’s first and last name.",
    "transfer.row.guest": "Passenger",
    "transfer.cancel.keep": "Keep transfer",
    "transfer.cancel.sureBtn": "Yes, cancel transfer",
    "transfer.btn.reinstate": "Restore transfer",
    "transfer.toast.cancelled": "Transfer cancelled",
    "transfer.changes.text": "These changes are already in your transfer.",
    "transfer.form.who": "Who is the transfer for?",
    "transfer.cancel.r7": "My flight or train changed",
    "transfer.cancel.r9": "I’ll get there another way",
    "transfer.cancel.r2": "I booked another transfer",
    "transfer.cancel.r10": "Concerns about the transfer",
    'toast.messageSent': 'Message sent',
  },
};

/* Language catalogue. English is inline; the others load from locales/<code>.js. A language
   without a file (en-US, es-MX) falls back to English text but uses its
   own locale for dates, numbers and plurals. */
const LANG_META = {
  en: { name: 'English (UK)', flag: 'gb', locale: 'en-GB' },
  'en-US': { name: 'English (US)', flag: 'us', locale: 'en-US' },
  de: { name: 'Deutsch', flag: 'de', locale: 'de-DE' },
  nl: { name: 'Nederlands', flag: 'nl', locale: 'nl-NL' },
  fr: { name: 'Français', flag: 'fr', locale: 'fr-FR' },
  es: { name: 'Español', flag: 'es', locale: 'es-ES' },
  'es-MX': { name: 'Español (MX)', flag: 'mx', locale: 'es-MX' },
  ca: { name: 'Català', flag: 'ad', locale: 'ca-ES' },
  it: { name: 'Italiano', flag: 'it', locale: 'it-IT' },
  pt: { name: 'Português (PT)', flag: 'pt', locale: 'pt-PT' },
  'pt-BR': { name: 'Português (BR)', flag: 'br', locale: 'pt-BR' },
  no: { name: 'Norsk', flag: 'no', locale: 'nb-NO' },
  fi: { name: 'Suomi', flag: 'fi', locale: 'fi-FI' },
  sv: { name: 'Svenska', flag: 'se', locale: 'sv-SE' },
  da: { name: 'Dansk', flag: 'dk', locale: 'da-DK' },
  cs: { name: 'Čeština', flag: 'cz', locale: 'cs-CZ' },
  hu: { name: 'Magyar', flag: 'hu', locale: 'hu-HU' },
  ro: { name: 'Română', flag: 'ro', locale: 'ro-RO' },
  pl: { name: 'Polski', flag: 'pl', locale: 'pl-PL' },
  el: { name: 'Ελληνικά', flag: 'gr', locale: 'el-GR' },
  tr: { name: 'Türkçe', flag: 'tr', locale: 'tr-TR' },
  bg: { name: 'Български', flag: 'bg', locale: 'bg-BG' },
  uk: { name: 'Українська', flag: 'ua', locale: 'uk-UA' },
  ja: { name: '日本語', flag: 'jp', locale: 'ja-JP' },
  zh: { name: '简体中文', flag: 'cn', locale: 'zh-CN' },
  'zh-TW': { name: '繁體中文', flag: 'tw', locale: 'zh-TW' },
  ko: { name: '한국어', flag: 'kr', locale: 'ko-KR' },
  ar: { name: 'العربية', flag: 'sa', locale: 'ar-SA' },
  he: { name: 'עברית', flag: 'il', locale: 'he-IL' },
  hi: { name: 'हिन्दी', flag: 'in', locale: 'hi-IN' },
  id: { name: 'Bahasa Indonesia', flag: 'id', locale: 'id-ID' },
  ms: { name: 'Bahasa Malaysia', flag: 'my', locale: 'ms-MY' },
  th: { name: 'ภาษาไทย', flag: 'th', locale: 'th-TH' },
  vi: { name: 'Tiếng Việt', flag: 'vn', locale: 'vi-VN' },
  hr: { name: 'Hrvatski', flag: 'hr', locale: 'hr-HR' },
  sr: { name: 'Srpski', flag: 'rs', locale: 'sr-Latn-RS' },
  sk: { name: 'Slovenčina', flag: 'sk', locale: 'sk-SK' },
  sl: { name: 'Slovenščina', flag: 'si', locale: 'sl-SI' },
  lt: { name: 'Lietuvių', flag: 'lt', locale: 'lt-LT' },
  lv: { name: 'Latviešu', flag: 'lv', locale: 'lv-LV' },
  et: { name: 'Eesti', flag: 'ee', locale: 'et-EE' },
  is: { name: 'Íslenska', flag: 'is', locale: 'is-IS' },
  fil: { name: 'Filipino', flag: 'ph', locale: 'fil-PH' },
};
const LANGS = Object.keys(LANG_META);
let lang = (() => {
  const q = new URLSearchParams(location.search).get('lang');
  if (LANGS.includes(q)) return q;
  const saved = localStorage.getItem('lang');
  if (LANGS.includes(saved)) return saved;
  const nav = navigator.language || 'en';
  if (LANGS.includes(nav)) return nav;
  return LANGS.includes(nav.slice(0, 2)) ? nav.slice(0, 2) : 'en';
})();

// Messages for a language: its own block, else its base language, else none (→ English)
const messages = () => MESSAGES[lang] ?? MESSAGES[lang.split('-')[0]] ?? {};
const localeOf = () => LANG_META[lang].locale;

const fill = (s, vars = {}) => s.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? vars[k] : `{${k}}`));

// A page variant (<body data-kind="table">) reuses every key and overrides some of them with
// '<kind>.<key>'. Lookup order: own language variant → English variant → own language → English.
const VARIANT = document.body?.dataset.kind ?? '';
function lookupPair(key) {
  const v = VARIANT && `${VARIANT}.${key}`;
  if (v && (v in messages() || v in MESSAGES.en)) return [messages()[v], MESSAGES.en[v]];
  return [messages()[key], MESSAGES.en[key]];
}

function t(key, vars) {
  const [own, en] = lookupPair(key);
  const s = own ?? en ?? key;
  return typeof s === 'string' ? fill(s, vars) : key;
}

function tp(key, n) {
  const [own, en] = lookupPair(key);
  const forms = own ?? en;
  // English fallback forms only know one/other, so pick plural rules to match
  const rule = new Intl.PluralRules(own ? localeOf() : 'en').select(n);
  const s = forms[rule] ?? forms.other;
  return fill(s, { n: n.toLocaleString(localeOf()) });
}

function applyI18n(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => (el.textContent = t(el.dataset.i18n)));
  root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => (el.placeholder = t(el.dataset.i18nPlaceholder)));
  root.querySelectorAll('[data-i18n-aria]').forEach((el) => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
}

const RTL = ['ar', 'he'];

function setLang(next) {
  lang = next;
  localStorage.setItem('lang', next);
  document.documentElement.lang = next;
  document.documentElement.dir = RTL.includes(next.split('-')[0]) ? 'rtl' : 'ltr';
}

// English ships inline; every other language is a file in locales/,
// loaded once on demand. A regional variant without its own file uses its base language.
const LOCALE_FILES = ['de', 'nl', 'fr', 'es', 'ca', 'it', 'pt', 'pt-BR', 'no', 'fi', 'sv', 'da', 'cs', 'hu', 'ro', 'pl', 'el', 'tr', 'bg', 'uk', 'ja', 'zh', 'zh-TW', 'ko', 'th', 'ar', 'he', 'hi', 'id', 'ms', 'vi', 'hr', 'sr', 'sk', 'sl', 'lt', 'lv', 'et', 'is', 'fil'];

function loadScript(code) {
  return new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = `locales/${code}.js`;
    s.onload = s.onerror = resolve; // a missing file falls back to English
    document.head.append(s);
  });
}

function loadLang(code) {
  const file = LOCALE_FILES.includes(code) ? code : code.split('-')[0];
  if (MESSAGES[file] || !LOCALE_FILES.includes(file)) return Promise.resolve();
  return loadScript(file);
}
