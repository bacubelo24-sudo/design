/* ==========================================================
   Reference pages: booking confirmation for a stay (index.html)
   and for a restaurant table (table.html, <body data-kind="table">).
   Preview params: ?theme=gray|direct|reserve|platinum  ?data=full|limited|nothing
   ?lang=en|…  ?check=pass|code|captcha|captcha-error|off  ?clean (the logo does not lead to the hub)
   The workspace hub (index.html at the root) sets them; ?state= and ?price=high work by hand only
   ========================================================== */
const KIND = ['table', 'transfer', 'flight'].includes(document.body.dataset.kind) ? document.body.dataset.kind : 'stay';
// A transfer and a table both turn on one moment in time (a pickup / a visit), not a night range
const TABLEISH = KIND === 'table' || KIND === 'transfer';
// What the price is counted in: nights for a stay, guests otherwise (a transfer's price is fixed per vehicle)
const UNIT = TABLEISH ? 'guests' : 'nights';
const params = new URLSearchParams(location.search);
const pick = (key, allowed, fallback) => (allowed.includes(params.get(key)) ? params.get(key) : fallback);
let theme = pick('theme', ['gray', 'direct', 'reserve', 'platinum'], 'gray');
const dataset = pick('data', ['full', 'limited', 'nothing'], 'full');
const previewState = pick('state', ['awaiting', 'cancelled'], 'awaiting');
// A shared trip: the same trip as an empty booking with its own ID
const previewShared = params.get('share') === '1';
const previewPrice = pick('price', ['paid', 'free', 'high'], 'paid');
// Deposit typed on the start page: one passenger in the lowest class; the others follow their rate
const previewDeposit = /^\d{1,6}(\.\d{1,2})?$/.test(params.get('deposit') ?? '') ? Number(params.get('deposit')) : 0;
// Table only: which of time and guests the booking came without
const previewVisit = pick('visit', ['full', 'notime', 'noguests', 'none'], 'full');
// Transfer only: which of the trip facts the booking came without (empty-data previews)
const previewFields = pick('fields', ['full', 'notime', 'nopax', 'nobags', 'noaddr', 'none'], 'full');

/* ==========================================================
   Booking data. The page itself holds none: until the visitor check is
   passed there is nothing to read. After it, the backend answers with
   one import row, every value a JSON string ("" when empty):
   id;name;checkin;checkout;price;email;phone;title;address;image;
   guests_count;auth_key;hotel_id;stars;reviews;hotel_rating;
   hotel_country;booking_url
   checkin: "14.01.2027" for a stay, "11.12.2026 18:30" for a table
   (ISO "2027-01-14" is read too). Any field but id and checkin may be
   empty — render must cope with null everywhere.
   Fields of this page:
   title        the flight's name; empty: nothing in its place
   checkin      departure date and time; checkout: arrival date and time
   departure    the place it leaves from: the city, then after a comma the airport or address
   arrival      the place it goes to, written the same way
   class        economy | premium | business | first
   barcode      URL of the ready barcode image; empty: no barcode block
   ========================================================== */
const ROW_FIELDS = ['id', 'name', 'checkin', 'checkout', 'price', 'email', 'phone', 'title', 'address', 'image', 'guests_count', 'auth_key', 'hotel_id', 'stars', 'reviews', 'hotel_rating', 'hotel_country', 'booking_url', 'departure', 'arrival', 'class', 'barcode', 'luggage', 'distance_km', 'duration_min', 'vehicle', 'shared'];

// Missing fields and a {{field}} left as it is count as empty
function readRow(raw = {}) {
  const row = {};
  for (const k of ROW_FIELDS) {
    const v = raw[k] == null ? '' : String(raw[k]).trim();
    row[k] = /^\{\{\w+\}\}$/.test(v) ? '' : v;
  }
  return row;
}

// Preview bookings: the reference has no backend to answer
const PREVIEW_ROWS = {
  stay: {
    id: '4821773109', name: 'Elena Marquez', checkin: '14.01.2027', checkout: '18.01.2027', price: '842.00',
    email: 'elena.marquez@example.com', phone: '+34 612 345 678', title: 'Casa Alameda',
    address: 'Calle Feria 48, 41003 Seville, Spain',
    image: 'linear-gradient(160deg, #C9A57A 0%, #9C6E47 55%, #5E4330 100%)', // real data: a photo URL
    guests_count: '2', auth_key: 'demo', hotel_id: '1042', stars: '4', reviews: '1284', hotel_rating: '8.9',
    hotel_country: 'ES', booking_url: '',
  },
  table: {
    id: '7305128846', name: 'Elena Marquez', checkin: '14.01.2027 20:30', checkout: '', price: '80.00',
    email: 'elena.marquez@example.com', phone: '+34 612 345 678', title: 'Mar de Fondo',
    address: 'Calle Betis 52, 41010 Seville, Spain',
    image: 'linear-gradient(160deg, #4F6B63 0%, #33473F 50%, #1E2B27 100%)',
    guests_count: '4', auth_key: 'demo', hotel_id: '2210', stars: '', reviews: '846', hotel_rating: '9.3',
    hotel_country: 'ES', booking_url: '',
  },
  transfer: {
    id: '5293481067', name: 'Elena Marquez', checkin: '14.01.2027 13:20', checkout: '', price: '48.00',
    email: 'elena.marquez@example.com', phone: '+34 612 345 678',
    image: 'linear-gradient(160deg, #3C4A66 0%, #28324A 55%, #161C2B 100%)', // real data: a photo URL
    guests_count: '3', auth_key: 'demo',
    from_place: 'Seville Airport', from_sub: 'SVQ · Terminal 1, arrivals',
    to_place: 'Casa Alameda', to_sub: 'Calle Feria 48, 41003 Seville',
    luggage: '2',
  },
  // checkin: departure, checkout: landing, both local time.
  flight: {
    id: '7049316528', name: 'Elena Marquez', checkin: '14.01.2027 10:45', checkout: '14.01.2027 13:25', price: '400.00',
    email: 'elena.marquez@example.com', phone: '+34 612 345 678', guests_count: '2', auth_key: 'demo',
    title: 'Aurora Air XA 3154', departure: 'Seville, SVQ · Terminal 1', arrival: 'Rome, FCO · Terminal 3',
    duration_min: '160', class: 'economy',
    barcode: 'barcode-sample.svg', // a sample; real data: the URL of the image the backend makes
  },
};

function previewRow() {
  const row = { ...PREVIEW_ROWS[KIND] };
  // No photo, address or rating came through the import
  if (dataset !== 'full') Object.assign(row, { address: '', image: '', stars: '', reviews: '', hotel_rating: '' });
  if (dataset !== 'full' && KIND === 'transfer') Object.assign(row, { from_sub: '', to_sub: '' });
  if (dataset !== 'full' && KIND === 'flight') Object.assign(row, { departure: 'Seville', arrival: 'Rome', duration_min: '' });
  // Only the name (a transfer: the two endpoints), the date and the guest's own details
  if (dataset === 'nothing') {
    Object.assign(row, { guests_count: '', luggage: '' });
    if (TABLEISH || KIND === 'flight') row.checkin = row.checkin.split(' ')[0];
    if (KIND === 'flight') Object.assign(row, { title: '', checkout: '', class: '', barcode: '', departure: '', arrival: '' });
  }
  // Someone else's booking of the same flight: no guest, class or party yet; the price is one economy passenger's
  if (previewShared && KIND === 'flight') return Object.assign(row, { id: String(7e9 + Math.floor(Math.random() * 1e9)), name: '', email: '', phone: '', guests_count: '', class: '', barcode: '', price: '200.00', shared: '1' });
  // A free booking (promo code): the backend's minimum deposit is held instead
  if (previewPrice === 'free') row.price = '0';
  // Above the €1,000 a payment the International and Backup gateways take
  if (previewPrice === 'high') row.price = KIND === 'table' ? '1200.00' : '2460.00';
  if (KIND === 'table' && ['notime', 'none'].includes(previewVisit)) row.checkin = row.checkin.split(' ')[0];
  if (KIND === 'table' && ['noguests', 'none'].includes(previewVisit)) row.guests_count = '';
  // Transfer empty-data previews: drop a fact so the guest fills it on the page
  if (KIND === 'transfer') {
    const f = previewFields;
    if (['notime', 'none'].includes(f)) row.checkin = (row.checkin || '').split(' ')[0];
    if (['nopax', 'none'].includes(f)) row.guests_count = '';
    if (['nobags', 'none'].includes(f)) row.luggage = '';
    if (['noaddr', 'none'].includes(f)) Object.assign(row, { from_sub: '', to_sub: '' });
  }
  return row;
}

// Backend settings, the same for every booking of the property
const SETTINGS = {
  currency: 'EUR',
  // Held when the booking itself costs nothing (promo code)
  minDeposit: 70,
  // Restaurant: how long a table is kept, the largest party and the times it takes bookings for
  table: {
    durationMin: 120,
    // Any time of day, every half hour: 00:00, 00:30 … 23:30
    slots: Array.from({ length: 48 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`),
    // The largest party bookable online; a bigger group contacts the restaurant
    maxGuests: 50,
  },
  // Transfer: the largest party and luggage bookable online; the price is fixed by the operator
  transfer: {
    maxPax: 8,
    maxBags: 16,
  },
  // Flight: the most passengers one booking takes online, the economy deposit of one passenger, and every
  // class as a share of economy, for the deposit and the fare alike
  flight: { maxPax: 9, minDeposit: 200, classRate: { economy: 1, premium: 1.3, business: 2.5, first: 4.5 } },
  // How far ahead and how long a booking can be
  bookUntil: '2027-12-31',
  maxNights: 30,
  // One Stripe Checkout URL per gateway; the guest picks the one with lower fees for their card.
  // From the backend: URL, methods, the guest countries the gateway is recommended for and the
  // largest single payment it takes (maxAmount, none = no limit); a larger sum is charged in parts.
  gateways: {
    international: { url: 'pay-demo.html?gw=international', methods: ['card'], maxAmount: 70, recommendedFor: ['us', 'ca', 'au', 'nz', 'jp', 'kr', 'sg', 'ae', 'il', 'br', 'mx'] },
    backup: { url: 'pay-demo.html?gw=backup', methods: ['card', 'google_pay'], maxAmount: 1000, recommendedFor: [] },
    european: { url: 'pay-demo.html?gw=european', methods: ['card', 'apple_pay', 'google_pay'], recommendedFor: ['at', 'be', 'bg', 'hr', 'cy', 'cz', 'dk', 'ee', 'fi', 'fr', 'de', 'gr', 'hu', 'ie', 'it', 'lv', 'lt', 'lu', 'mt', 'nl', 'pl', 'pt', 'ro', 'sk', 'si', 'es', 'se', 'no', 'ch', 'is', 'gb'] },
  },
};

// A number out of an import value that may carry a currency ("136.76 EUR", "€1.200,50") and group separators.
// The rightmost of . or , is the decimal point; the other groups thousands. A lone separator with 1–2 trailing
// digits is a decimal point, otherwise it groups thousands. Returns null when there is no number.
const num = (v) => {
  if (v == null) return null;
  let s = String(v).replace(/[^\d.,-]/g, ''); // drop currency text, symbols and spaces
  if (s === '' || s === '-') return null;
  const c = s.lastIndexOf(','), d = s.lastIndexOf('.');
  if (c > -1 && d > -1) {
    const dec = c > d ? ',' : '.';
    s = s.split(dec === ',' ? '.' : ',').join('').replace(dec, '.');
  } else {
    const sep = c > -1 ? ',' : d > -1 ? '.' : '';
    const parts = sep ? s.split(sep) : [s];
    if (sep) s = parts.length === 2 && parts[1].length <= 2 ? parts.join('.') : parts.join('');
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
};
const count = (v) => (Number.parseInt(v, 10) > 0 ? Number.parseInt(v, 10) : null);
const pad2 = (n) => String(n).padStart(2, '0');
// "11.12.2026 18:30" or "2026-12-11 18:30" → { date: '2026-12-11', time: '18:30' }; time is null when absent
function parseWhen(v) {
  const ru = /^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:[ T]+(\d{1,2}):(\d{2}))?$/.exec(v ?? '');
  const iso = /^(\d{4})-(\d{2})-(\d{2})(?:[ T]+(\d{1,2}):(\d{2}))?/.exec(v ?? '');
  const [y, m, d, h, min] = ru ? [ru[3], ru[2], ru[1], ru[4], ru[5]] : iso ? iso.slice(1, 6) : [];
  if (!y) return { date: null, time: null };
  return { date: `${y}-${pad2(m)}-${pad2(d)}`, time: h ? `${pad2(h)}:${min}` : null };
}

/* The guest URL is /{country}/{auth_key}/{h|r}/{id}: the key and the id are read from the path. A shortened link is one
   segment /{h|r}{theme-digit}{6}; the page sends {code} instead of {key, id}. Both carry a theme digit (1 Classic,
   2 Universal, 3 Premium) up front, so the visitor check is themed before the card loads. Opened without such a path
   (the reference itself), LINK is null and the demo data is used. */
const THEME_BY_DIGIT = { 1: 'direct', 2: 'gray', 3: 'reserve' };
const LINK = (() => {
  const p = location.pathname.split('/').filter(Boolean);
  const last = p.at(-2) || '';
  if (p.length >= 2 && (last.at(-1) === 'h' || last.at(-1) === 'r') && THEME_BY_DIGIT[last.at(-2)]) {
    // the new link /{country}/{core}{digit}{type}/{id}: the marker ends the segment, the key the backend wants is {digit}{core}
    return { key: last.at(-2) + last.slice(0, -2), id: p.at(-1), theme: THEME_BY_DIGIT[last.at(-2)] };
  }
  if (p.length >= 3 && (p.at(-2) === 'h' || p.at(-2) === 'r')) {
    const seg = p.at(-3); // an older link /{country}/{key}/{h|r}/{id}: {theme-digit}{10 hex}, or {10 hex} before themed links
    return { key: seg, id: p.at(-1), theme: seg.length === 11 ? THEME_BY_DIGIT[seg[0]] || null : null };
  }
  if (p.length === 1 && /^[hr][123][A-Za-z0-9]{6}$/.test(p[0])) return { code: p[0], theme: THEME_BY_DIGIT[p[0][1]] };
  return null;
})();
if (LINK?.theme) theme = LINK.theme; // the link's own theme wins over the default, so the gate is themed from the start
document.body.dataset.theme = theme; // apply it now (the gate shows before the card), not only at render()

// The visitor-check token the backend verifies (a Turnstile token when wired; '' while the check is bypassed)
let checkToken = '';
let capProof = null; // the guest's answer to our digits image, once solved (tier 2): { answer, token, exp }
let gatePass = null; // the server's pass ticket after a success — reused for changes and reloads this visit
// The operator's public Turnstile sitekey, injected by the edge (empty when the operator has the captcha off)
const SITEKEY = (typeof window !== 'undefined' && window.BAZA_SITEKEY) || '';
const PASS_KEY = 'visitPass'; // where the pass ticket is kept for this tab
let pendingLang = null; // a language the server has saved for this link, applied once its file is in
let serverGuest = null; // the guest's own saved form (country, extra guest, comment, cancelled), applied after the row
let cancelledOnLoad = false;

async function postBooking(path, extra) {
  const res = await fetch(path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...(LINK.code ? { code: LINK.code } : { key: LINK.key, id: LINK.id }),
      check: checkToken, blang: lang, ...(capProof ? { cap: capProof } : {}), ...(gatePass ? { pass: gatePass } : {}),
      ...(capMs != null ? { cap_ms: capMs } : {}), ...(capErr ? { cc: capErr } : {}), ...extra,
    }),
  });
  let data = {};
  try {
    data = await res.json();
  } catch {
    data = {};
  }
  // A success hands back a short-lived pass ticket: keep it so later changes and reloads skip the check this visit
  if (res.status === 200 && data && data.pass) {
    gatePass = data.pass;
    capMs = null; // the check time is logged once, with the first request that passed
    capErr = null; // and no error code once we are through
    try { sessionStorage.setItem(PASS_KEY, gatePass); } catch { /* private mode: keep it in memory only */ }
  }
  return { status: res.status, data };
}

// Tell the operator's live card what the guest did here (its «Лог действий») and that they are on the page (👁 Онлайн).
// Best-effort: a failed beat never touches the guest's screen. act: 'next'|'cancel'|'change'|'restore'|'ping'.
let supOpen = false; // whether the guest has the support window (Окно ТП) open right now — reported with every beat
function logAct(code) {
  if (LINK) postBooking('/booking/act', { act: code, sup: supOpen }).catch(() => {});
}

let heartbeat = false;
function startHeartbeat() {
  if (!LINK || heartbeat) return;
  heartbeat = true;
  const beat = () => { if (document.visibilityState === 'visible') logAct('ping'); };
  beat();
  setInterval(beat, 45000); // keeps 👁 Онлайн fresh while the page is open
  document.addEventListener('visibilitychange', beat);
}

// The theme and the saved language that come with the card. Returns a language to switch to, or null.
function applyServer(payload) {
  if (['gray', 'direct', 'reserve', 'platinum'].includes(payload.theme)) {
    theme = payload.theme;  // keep it so render()/renderProperty() don't fall back to the URL default
    document.body.dataset.theme = theme;
    renderFavicon();
  }
  serverGuest = payload.guest && typeof payload.guest === 'object' ? payload.guest : null;
  return payload.lang && LANGS.includes(payload.lang) && payload.lang !== lang ? payload.lang : null;
}

// The guest's own form, as it was last saved, laid over the booking so a reload brings it back
function applyGuest() {
  const g = serverGuest;
  if (!g) return;
  if (g.country) booking.booker.country = String(g.country).toUpperCase();
  if (typeof g.comment === 'string') booking.comment = g.comment;
  cancelledOnLoad = Boolean(g.cancelled);
  if (Array.isArray(g.chat)) { chat.length = 0; chat.push(...g.chat); } // the support dialog, as it was left
}

/* Production: POST /booking/row { key, id, check }. The backend verifies the check and only then answers with the
   row; a bad check → 403 (the guest stays on the visitor check), an invalid link → 404 (the maintenance page). */
async function fetchRow() {
  if (!LINK) {
    await new Promise((r) => setTimeout(r, 400));
    return readRow(previewRow()); // the reference preview, no backend to answer
  }
  const { status, data } = await postBooking('/booking/row', {});
  if (status === 403) throw { gate: true };
  if (status !== 200 || !data.row) throw { unavailable: true };
  pendingLang = applyServer(data);
  return readRow(data.row);
}

const SLOTS = SETTINGS.table.slots;
const MAX_GUESTS = SETTINGS.table.maxGuests;
const MAX_PAX = SETTINGS[KIND === 'flight' ? 'flight' : 'transfer'].maxPax;
const MAX_BAGS = SETTINGS.transfer.maxBags;

// Everything below is filled from the row once it arrives
let row, hotel, booking, ask, nights, nightlyRate, depositShare, trip;
if (previewDeposit && !LINK) SETTINGS.flight.minDeposit = previewDeposit; // never on a real guest link
// The guest pays the larger of the two: the price, or the minimum deposit when the price is below it (a free booking too)
function belowDeposit(total, min = booking.payment.minDeposit) { return has(total) && has(min) && total < min; }

function initData(r) {
  if (KIND === 'transfer') return initTransfer(r);
  if (KIND === 'flight') return initFlight(r);
  row = r;
  hotel = {
    id: row.hotel_id || null,
    name: row.title || null,
    stars: num(row.stars),
    address: row.address || null,
    rating: num(row.hotel_rating),
    ratingScale: 10,
    reviews: num(row.reviews),
    photo: row.image || null,
    country: row.hotel_country || null,
  };

  const when = parseWhen(row.checkin);
  const [firstName = '', ...lastName] = row.name.split(/\s+/).filter(Boolean);
  booking = {
    id: row.id,
    authKey: row.auth_key || null,
    url: row.booking_url || null,
    checkIn: when.date,
    checkOut: KIND === 'stay' ? parseWhen(row.checkout).date : null,
    // Table: the time comes with checkin; guests from guests_count
    time: KIND === 'table' ? when.time : null,
    guests: count(row.guests_count),
    durationMin: KIND === 'table' ? SETTINGS.table.durationMin : null,
    currency: SETTINGS.currency,
    // A stay: the price of the stay. A table: the deposit the restaurant set; it does not depend on the party size.
    total: num(row.price),
    // paid flips when the backend receives Stripe's webhook
    payment: { method: 'full', dueNow: null, minDeposit: SETTINGS.minDeposit, gateways: SETTINGS.gateways, paid: false },
    changed: false, // true once the guest's change request was applied
    booker: { email: row.email || null, firstName: firstName || null, lastName: lastName.join(' ') || null, country: null, phone: row.phone || null },
    guest: null, // null → the booker is the main guest
    comment: '',
  };
  applyGuest(); // the guest's own saved form, over the row
  booking.payment.dueNow = belowDeposit(booking.total) ? booking.payment.minDeposit : booking.total;
  // Table: a time or a party size the booking came without is picked by the guest on the page
  ask = { time: KIND === 'table' && !has(booking.time), guests: KIND === 'table' && !has(booking.guests) };
  nights = unitsOf();
  // Until there is a backend: one rate per night (or per guest), kept when the booking changes
  nightlyRate = KIND === 'stay' && nights > 0 ? booking.total / nights : 0;
  depositShare = booking.total ? booking.payment.dueNow / booking.total : 0;
}

/* Transfer: a route (two points), one pickup moment, passengers and luggage, and a vehicle class that
   sets the fixed price. The guest changes only the pickup date and time; the price follows the class. */
function initTransfer(r) {
  row = r;
  // hotel stands in for the "property": a transfer has none, so only the photo and country are kept
  hotel = { id: null, name: null, stars: null, address: null, rating: null, ratingScale: 10, reviews: null, photo: row.image || null, country: row.hotel_country || null };
  trip = {
    from: { place: row.from_place || null, sub: row.from_sub || null },
    to: { place: row.to_place || null, sub: row.to_sub || null },
  };
  const when = parseWhen(row.checkin);
  const [firstName = '', ...lastName] = row.name.split(/\s+/).filter(Boolean);
  booking = {
    id: row.id,
    authKey: row.auth_key || null,
    url: row.booking_url || null,
    checkIn: when.date,
    checkOut: null,
    time: when.time,
    guests: count(row.guests_count), // passengers
    luggage: num(row.luggage), // bags
    durationMin: null,
    currency: SETTINGS.currency,
    total: num(row.price) ?? 0,
    payment: { method: 'full', dueNow: null, minDeposit: SETTINGS.minDeposit, gateways: SETTINGS.gateways, paid: false },
    changed: false,
    booker: { email: row.email || null, firstName: firstName || null, lastName: lastName.join(' ') || null, country: null, phone: row.phone || null },
    guest: null,
    comment: '',
  };
  applyGuest();
  booking.payment.dueNow = belowDeposit(booking.total) ? booking.payment.minDeposit : booking.total;
  // A date, time or party size the booking came without: the guest sets it on the page
  ask = { when: !has(booking.checkIn), time: !has(booking.time), pax: !has(booking.guests) };
  nights = 0;
  nightlyRate = 0;
  depositShare = booking.total ? booking.payment.dueNow / booking.total : 0;
}

/* Flight: one flight per booking. The guest chooses the class and the number of passengers on the card
   and asks for another date in the change dialog; the fare is per passenger and depends on the class. */
const CLASSES = ['economy', 'premium', 'business', 'first'];
// "Premium Economy", "BUSINESS" … → our own id; a class we do not know keeps its name
const classId = (v) => (!has(v) ? null : /prem/i.test(v) ? 'premium' : /bus/i.test(v) ? 'business' : /first/i.test(v) ? 'first' : /eco/i.test(v) ? 'economy' : v);
const className = (id) => (CLASSES.includes(id) ? t(`flight.${id}`) : id);
// A class we do not know has no rate, so there is nothing to switch it to
const classesOnSale = () => (has(trip.booked) && !CLASSES.includes(trip.booked) ? [trip.booked] : CLASSES);
const classRate = (c) => SETTINGS.flight.classRate[c] ?? 1; // unknown yet: counted as economy
// One field holds the whole place: "Rome, FCO · Terminal 3" → the city large, the rest in the small line under it
const placeParts = (v) => {
  const [place, ...rest] = v.split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
  return { place: place ?? null, sub: rest.join(', ') || null };
};
function initFlight(r) {
  row = r;
  const when = parseWhen(row.checkin);
  // Landing: its local time and how many days after departure it is, so a changed date moves it too
  const landing = (v, day) => { const a = parseWhen(v); return { time: a.time, days: a.date && day ? nightsBetween(day, a.date) : 0 }; };
  const from = placeParts(row.departure);
  const to = placeParts(row.arrival);
  trip = {
    barcode: row.barcode || null, // image URL
    booked: classId(row.class), // the class the booking came with
    price: num(row.price),
    pax: count(row.guests_count),
    shared: row.shared === '1',
    out: { from, to, dep: when.time, arr: landing(row.checkout, when.date), title: row.title || null, min: count(row.duration_min) },
  };
  // hotel stands in for the "property": the route names the PDF and the cancel summary
  hotel = { id: row.hotel_id || null, name: [from.place, to.place].filter(Boolean).join(' – ') || null, stars: null, address: null, rating: null, ratingScale: 10, reviews: null, photo: null, country: row.hotel_country || null };
  const [firstName = '', ...lastName] = row.name.split(/\s+/).filter(Boolean);
  booking = {
    id: row.id,
    authKey: row.auth_key || null,
    url: row.booking_url || null,
    checkIn: when.date,
    checkOut: null,
    cabin: classId(row.class),
    time: when.time,
    guests: count(row.guests_count), // passengers
    durationMin: null,
    currency: SETTINGS.currency,
    total: num(row.price),
    // The deposit is per passenger, so it follows the class and the party size
    payment: { method: 'full', dueNow: null, get minDeposit() { return depositFor(booking.guests, booking.cabin); }, gateways: SETTINGS.gateways, paid: false },
    changed: false,
    booker: { email: row.email || null, firstName: firstName || null, lastName: lastName.join(' ') || null, country: null, phone: row.phone || null },
    guest: null,
    comment: '',
  };
  applyGuest();
  // A shared trip without a class or party: its price is one economy passenger's, and there is no total yet
  if (trip.shared && !(has(booking.cabin) && has(booking.guests))) {
    Object.assign(trip, { booked: null, pax: 1 });
    booking.total = null;
  }
  booking.payment.dueNow = belowDeposit(booking.total) ? booking.payment.minDeposit : booking.total;
  ask = {};
  nights = unitsOf();
  nightlyRate = 0;
  depositShare = booking.total ? booking.payment.dueNow / booking.total : 0;
}
// The booked price rescaled to the class and party size chosen. Unknown party size: the price is taken as is, for everyone
const fareTotal = (pax, cabin) => (has(trip.price) ? Math.round(trip.price * (classRate(cabin) / classRate(trip.booked)) * (pax && trip.pax ? pax / trip.pax : 1) * 100) / 100 : null);
const depositFor = (pax, cabin) => Math.round(SETTINGS.flight.minDeposit * classRate(cabin) * (pax || 1) * 100) / 100;
// What the guest is asked for: the fare, or the deposit when the fare is lower
const askedFor = (pax, cabin) => (belowDeposit(fareTotal(pax, cabin), depositFor(pax, cabin)) ? depositFor(pax, cabin) : fareTotal(pax, cabin));
const addDays = (v, n) => { const d = toDate(v); return iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)); };

/* ==========================================================
   Helpers
   ========================================================== */
const locale = () => localeOf();

const toDate = (iso) => new Date(`${iso}T00:00:00`);
const fmt = (iso, opts) => new Intl.DateTimeFormat(locale(), opts).format(toDate(iso));
const money = (n) => new Intl.NumberFormat(locale(), { style: 'currency', currency: booking.currency }).format(n);
const currencySymbol = () =>
  new Intl.NumberFormat(locale(), { style: 'currency', currency: booking.currency, currencyDisplay: 'narrowSymbol' })
    .formatToParts(0)
    .find((p) => p.type === 'currency').value;

const DAY = 86400000;
const nightsBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / DAY);
// Units the price is counted in: nights of a stay, or guests at a table (a transfer keeps a fixed price)
const unitsOf = () => (KIND === 'flight' ? 0 : KIND === 'stay' ? nightsBetween(booking.checkIn, booking.checkOut) : booking.guests);
// The price of the booking itself; a free one (promo) reads 0.00
const shownTotal = () => booking.total;
// The minimum deposit is paid instead of a lower price: the panel shows that sum, with the note above it
const depositOnly = () => belowDeposit(booking.total);
// Once paid, the deposit stays at the sum that was taken
const panelTotal = () => (depositOnly() ? (booking.payment.paid ? booking.payment.dueNow : booking.payment.minDeposit) : shownTotal());
// What is paid online for a given total, never less than the minimum deposit
const dueFor = (total) =>
  belowDeposit(total) ? booking.payment.minDeposit
    : booking.payment.method === 'full' ? total : Math.round(total * depositShare * 100) / 100;
const dateRange = (a, b) => `${fmt(a, { day: 'numeric', month: 'short' })} – ${fmt(b, { day: 'numeric', month: 'short', year: 'numeric' })}`;
const summaryRows = (rows) => rows.filter(([, v]) => has(v)).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
// 20:30 → the guest's own clock format (20:30, 8:30 PM…)
const clock = (hhmm) => {
  if (!has(hhmm)) return '—';
  const [h, m] = hhmm.split(':').map(Number);
  // 24-hour clocks read 00:30, 12-hour ones 12:30 AM
  const h12 = new Intl.DateTimeFormat(locale(), { hour: 'numeric' }).resolvedOptions().hour12;
  return new Intl.DateTimeFormat(locale(), { hour: h12 ? 'numeric' : '2-digit', minute: '2-digit' }).format(new Date(2000, 0, 1, h, m));
};
const duration = (min) =>
  new Intl.NumberFormat(locale(), { style: 'unit', unit: min % 60 ? 'minute' : 'hour', unitDisplay: 'long' }).format(min % 60 ? min : min / 60);
// Just the pickup day, no time — the transfer shows date and time on separate rows
const dateOnly = (iso) => (has(iso) ? fmt(iso, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }) : '');
// When: the dates of a stay, or the day and time of a table / transfer pickup
const whenText = (b = booking) => {
  if (KIND === 'flight') return dateOnly(b.checkIn);
  if (!TABLEISH) return dateRange(b.checkIn, b.checkOut);
  if (!has(b.checkIn)) return '';
  return [fmt(b.checkIn, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }), has(b.time) ? clock(b.time) : ''].filter(Boolean).join(', ');
};
const hotelName = () => (has(hotel.name) ? hotel.name : '—');

/* Dial codes. Prefix → ISO for parsing; ISO → code for the picker. */
const DIAL = {
  1: 'us', 7: 'ru', 20: 'eg', 27: 'za', 30: 'gr', 31: 'nl', 32: 'be', 33: 'fr', 34: 'es', 36: 'hu', 39: 'it',
  40: 'ro', 41: 'ch', 43: 'at', 44: 'gb', 45: 'dk', 46: 'se', 47: 'no', 48: 'pl', 49: 'de', 51: 'pe', 52: 'mx',
  54: 'ar', 55: 'br', 56: 'cl', 57: 'co', 60: 'my', 61: 'au', 62: 'id', 63: 'ph', 64: 'nz', 65: 'sg', 66: 'th',
  77: 'kz', 81: 'jp', 82: 'kr', 84: 'vn', 86: 'cn', 90: 'tr', 91: 'in', 92: 'pk', 351: 'pt', 352: 'lu', 353: 'ie',
  354: 'is', 356: 'mt', 357: 'cy', 358: 'fi', 359: 'bg', 370: 'lt', 371: 'lv', 372: 'ee', 373: 'md', 374: 'am',
  375: 'by', 380: 'ua', 381: 'rs', 385: 'hr', 386: 'si', 420: 'cz', 421: 'sk', 852: 'hk', 886: 'tw', 966: 'sa',
  971: 'ae', 972: 'il', 974: 'qa', 992: 'tj', 993: 'tm', 994: 'az', 995: 'ge', 996: 'kg', 998: 'uz',
};
const ISO_DIAL = Object.fromEntries(Object.entries(DIAL).map(([code, iso]) => [iso, iso === 'kz' ? '7' : code]));
const flagUrl = (iso) => `https://flagcdn.com/${iso}.svg`;
const regionName = (iso) => new Intl.DisplayNames([locale()], { type: 'region' }).of(iso.toUpperCase());

function parsePhone(phone) {
  if (!has(phone)) return { iso: null, national: '' };
  const trimmed = phone.trim();
  if (!trimmed.startsWith('+')) return { iso: null, national: trimmed };
  const digits = trimmed.replace(/\D/g, '');
  for (let len = 3; len >= 1; len--) {
    const iso = DIAL[digits.slice(0, len)];
    if (iso) {
      const code = ISO_DIAL[iso];
      return { iso, national: trimmed.replace(new RegExp(`^\\+\\s*${code.split('').join('\\s*')}\\s*`), '') };
    }
  }
  return { iso: null, national: trimmed };
}




/* ==========================================================
   Top bar: fixed currency, language menu
   ========================================================== */
function renderTopbar() {
  $('#lang-flag').src = flagUrl(LANG_META[lang].flag);
  $('#lang-flag').alt = LANG_META[lang].name;
  renderFavicon();
  if (!booking) return;
  if (KIND !== 'flight' && has(hotel.name)) document.title = hotel.name;
  $('#currency').textContent = currencySymbol();
  $('#currency').title = t('topbar.currencyName', { code: booking.currency });
  $('#currency').setAttribute('aria-label', booking.currency);
}

/* Tab icon = the top-left logo on the theme's top bar colour */
let faviconKey = '';
function renderFavicon() {
  const bg = getComputedStyle($('.topbar')).backgroundColor;
  if (bg === faviconKey) return;
  faviconKey = bg;
  const mark = $('.logo__mark').innerHTML
    // design-lint-allow: raw-color-js — favicon is a standalone SVG file, it can't read CSS tokens
    .replaceAll('currentColor', '#fff')
    .replaceAll('var(--c-topbar)', bg);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36"><rect width="36" height="36" rx="8" fill="${bg}"/><g transform="translate(3 3) scale(0.8333)">${mark}</g></svg>`;
  let link = document.querySelector('link[rel="icon"]');
  if (!link) link = Object.assign(document.createElement('link'), { rel: 'icon', type: 'image/svg+xml' }), document.head.append(link);
  link.href = 'data:image/svg+xml,' + encodeURIComponent(svg);
}

function renderLangs() {
  $('#langs').innerHTML = LANGS.map(
    (l) => `<button class="lang" type="button" role="radio" aria-checked="${l === lang}" data-lang="${l}" lang="${LANG_META[l].locale}"><img src="${flagUrl(LANG_META[l].flag)}" alt="" loading="lazy">${LANG_META[l].name}</button>`,
  ).join('');
}

function bindTopbar() {
  $('#lang-btn').addEventListener('click', () => {
    renderLangs();
    $('#dlg-lang').showModal();
    $('#langs [aria-checked="true"]').focus();
  });
  $('#lang-close').addEventListener('click', () => $('#dlg-lang').close());
  $('#dlg-lang').addEventListener('click', (e) => e.target === e.currentTarget && e.currentTarget.close());
  $('#langs').addEventListener('click', (e) => {
    const next = e.target.closest('[data-lang]')?.dataset.lang;
    if (!next) return;
    $('#dlg-lang').close();
    loadLang(next).then(() => {
      setLang(next);
      render();
      if (LINK) postBooking('/booking/lang', { lang: next }).catch(() => {}); // remembered for every later visit
    });
  });
}

/* ==========================================================
   Property, stay, price
   ========================================================== */
// One date: a large day, its month and weekday
function renderDay(iso, prefix) {
  $(`#${prefix}-day`).textContent = fmt(iso, { day: 'numeric' });
  const month = (m) => esc(fmt(iso, { month: m, year: 'numeric' }).replace(/\s?г\.$/, ''));
  // Short month on phones so the line between the dates has room
  $(`#${prefix}-month`).innerHTML = `<span class="m-long">${month('long')}</span><span class="m-short">${month('short')}</span>`;
  $(`#${prefix}-weekday`).textContent = fmt(iso, { weekday: 'long' });
}

function renderProperty() {
  document.body.dataset.theme = theme;
  renderFavicon();
  if (KIND === 'transfer') return renderTransferProperty();
  if (KIND === 'flight') return renderFlightProperty();
  $$('[data-bind="hotel-name"]').forEach((el) => (el.textContent = hotelName()));

  $('#photo').hidden = !has(hotel.photo);
  if (has(hotel.photo)) {
    // design-lint-allow: inline-style-js — the photo URL is data, not style
    $('#photo').style.backgroundImage = /gradient\(/.test(hotel.photo) ? hotel.photo : `url("${hotel.photo}")`;
    $('#photo').setAttribute('aria-label', t('hotel.photo', { name: hotelName() }));
  }

  const stars = Number(hotel.stars);
  $('#stars').hidden = !(stars >= 1 && stars <= 5);
  if (!$('#stars').hidden) {
    $('#stars').textContent = '★'.repeat(stars);
    $('#stars').setAttribute('aria-label', t('hotel.stars', { n: stars }));
  }

  const parts = [];
  if (has(hotel.rating)) {
    const r = Number(hotel.rating);
    parts.push(`<span class="rating__score">${r.toLocaleString(locale(), { minimumFractionDigits: 1 })}</span>`);
  }
  if (has(hotel.reviews)) parts.push(`<span class="rating__reviews">${tp('reviews', Number(hotel.reviews))}</span>`);
  $('#rating').innerHTML = parts.join('');
  $('#rating').hidden = !parts.length;

  $('#address').hidden = !has(hotel.address);
  if (has(hotel.address)) {
    const q = encodeURIComponent(`${hotelName()}, ${hotel.address}`);
    $('#address').innerHTML = `${esc(hotel.address)}<a class="link" href="https://www.google.com/maps/search/?api=1&query=${q}" target="_blank" rel="noopener">${t('hotel.maps')}</a>`;
  }

  renderDay(booking.checkIn, 'in');
  if (KIND === 'stay') {
    renderDay(booking.checkOut, 'out');
    $('#nights').textContent = tp('nights', nights);
  } else {
    renderVisitPicks();
    $('#visit-duration').textContent = has(booking.durationMin) ? duration(booking.durationMin) : '';
  }

  $('#total-label').textContent = depositOnly() ? t('pay.depositLabel') : t('price.total', { nights: nights > 0 ? tp(UNIT, nights) : '' });
  // Table: the deposit comes off the bill
  if ($('#bill-note')) $('#bill-note').hidden = depositOnly();
  $('#total').textContent = has(panelTotal()) ? money(panelTotal()) : '—';
  $('#method').hidden = !has(booking.payment.method);

  $('#booking-id').textContent = booking.id;
  $('#booking-id-btn').setAttribute('aria-label', t('row.copyId', { id: booking.id }));
  $('#dlg-cancel-text').textContent = t('cancel.text', { hotel: hotelName() });
}

/* ==========================================================
   Transfer: the route card, trip facts and the vehicle class
   ========================================================== */
function renderTransferProperty() {
  renderRoute();
  $('#total-label').textContent = depositOnly() ? t('pay.depositLabel') : t('transfer.priceLabel');
  $('#total').textContent = has(panelTotal()) ? money(panelTotal()) : '—';
  $('#method').hidden = !has(booking.payment.method);
  $('#booking-id').textContent = booking.id;
  $('#booking-id-btn').setAttribute('aria-label', t('row.copyId', { id: booking.id }));
  $('#dlg-cancel-text').textContent = t('transfer.cancelText');
}

/* ==========================================================
   Flight: the flight, class and passengers
   ========================================================== */
const put = (id, v) => { $(id).textContent = has(v) ? v : ''; $(id).hidden = !has(v); };
// 160 → "2 hr 40 min", in the guest's language
const flightTime = (min) => [[Math.floor(min / 60), 'hour'], [min % 60, 'minute']].filter(([n]) => n > 0)
  .map(([n, unit]) => new Intl.NumberFormat(locale(), { style: 'unit', unit, unitDisplay: 'short' }).format(n).replace(/\s/g, '\u00a0')).join(' '); // a line may break between the units only

function renderLeg(id, leg, date) {
  $(`#${id}-date`).textContent = dateOnly(date);
  put(`#${id}-flight`, leg.title);
  put(`#${id}-dep`, has(leg.dep) ? clock(leg.dep) : '');
  put(`#${id}-arr`, has(leg.arr.time) ? clock(leg.arr.time) : '');
  $(`#${id}-dep-empty`).hidden = has(leg.dep);
  $(`#${id}-arr-empty`).hidden = has(leg.arr.time);
  // Neither time came: the cities stay hidden too. One known time keeps both, the guest needs to see where they fly
  const timed = has(leg.dep) || has(leg.arr.time);
  put(`#${id}-from`, timed ? leg.from.place : '');
  put(`#${id}-to`, timed ? leg.to.place : '');
  put(`#${id}-from-sub`, timed ? leg.from.sub : '');
  put(`#${id}-to-sub`, timed ? leg.to.sub : '');
  put(`#${id}-duration`, has(leg.min) ? flightTime(leg.min) : '');
  // Lands on another day: say which
  put(`#${id}-arr-date`, leg.arr.days ? fmt(addDays(date, leg.arr.days), { weekday: 'short', day: 'numeric', month: 'short' }) : '');
}

// The barcode image comes ready from the backend. None, one that fails to load, or a cancelled booking: no block
function renderBarcode() {
  const img = $('#barcode-img');
  const box = $('#barcode');
  box.hidden = !has(trip.barcode) || state === 'cancelled';
  if (box.hidden) return;
  img.alt = t('flight.barcode');
  img.onerror = () => { trip.barcode = null; box.hidden = true; };
  if (img.getAttribute('src') !== trip.barcode) img.src = trip.barcode;
}

function renderFlightProperty() {
  renderBarcode();
  renderLeg('out', trip.out, booking.checkIn);
  renderFacts();

  $('#total-label').textContent = t(depositOnly() ? 'pay.depositLabel' : 'pdf.total');
  $('#total').textContent = has(panelTotal()) ? money(panelTotal()) : '—';
  $('#method').hidden = !has(booking.payment.method);
  $('#booking-id').textContent = booking.id;
  $('#booking-id-btn').setAttribute('aria-label', t('row.copyId', { id: booking.id }));
  $('#dlg-cancel-text').textContent = t('cancel.text');
}

// The route as one line of text, for the cancel summary
const routeText = () => (trip ? [trip.from.place, trip.to.place].filter(Boolean).join(' → ') || '—' : '—');

// Pickup point, drop-off, the line between them, then the trip facts
function renderRoute() {
  const point = (p, side) => {
    $(`#${side}-place`).textContent = has(p.place) ? p.place : '—';
    // Keep the sub line in flow even when empty (CSS reserves one line), so the line sits on the place name's centre
    $(`#${side}-sub`).textContent = p.sub || '';
  };
  point(trip.from, 'from');
  point(trip.to, 'to');
  renderFacts();
}

// Date, time and passengers; luggage lives in the change dialog only. A value the booking carried shows as text; a missing
// one (ask.*) becomes an editable pick that asks the guest for it — like the restaurant.
function renderFacts() {
  if (KIND === 'flight') {
    // The guest chooses while the booking awaits confirmation; later changes go through the change dialog
    const open = state === 'awaiting';
    if (!open) ['#class-error', '#passengers-error'].forEach((id) => ($(id).hidden = true));
    // The only class on sale is nothing to choose from
    factPick('cabin-class', '#class-pick', open && (!has(booking.cabin) || classesOnSale().length > 1), booking.cabin, className(booking.cabin) ?? '');
    factPick('passengers', '#passengers-pick', open, booking.guests, has(booking.guests) ? booking.guests.toLocaleString(locale()) : '');
    $('#class-empty').hidden = open || has(booking.cabin);
    $('#pax-empty').hidden = open || has(booking.guests);
    return;
  }
  factDate();
  factPick('fact-time', '#fact-time-pick', ask.time, booking.time, has(booking.time) ? clock(booking.time) : '');
  factPick('passengers', '#passengers-pick', ask.pax, booking.guests, has(booking.guests) ? booking.guests.toLocaleString(locale()) : '');
}

// Pickup date: day, month and weekday; while it is missing the pick opens the change editor (it needs a calendar)
function factDate() {
  const pick = $('#fact-date-pick');
  const set = has(booking.checkIn);
  ['in-day', 'in-month', 'in-weekday'].forEach((id) => ($(`#${id}`).hidden = !set));
  pick.hidden = set;
  if (set) return renderDay(booking.checkIn, 'in');
  const text = t('transfer.pickDate');
  pick.classList.add('pick--empty');
  pick.innerHTML = `${ICONS.date}<span class="pick__value">${esc(text)}</span>${ICONS.chevron}`;
  pick.setAttribute('aria-label', `${t('transfer.pickupDate')}: ${text}`);
}

// One fact row: a value span when the booking carried it, otherwise an editable pick
function factPick(valueId, pickSel, asked, value, text) {
  const v = $(`#${valueId}`);
  const pick = $(pickSel);
  v.hidden = asked;
  pick.hidden = !asked;
  if (asked) renderPick(pick, value);
  else v.textContent = text;
}

// After a card pick fills a value: redraw the facts and clear any prompt that no longer applies
function afterTransferPick() {
  renderFacts();
  if (['fact-date-pick', 'fact-time-pick', 'passengers-pick'].some((id) => $(`#${id}`)?.getAttribute('aria-invalid') === 'true')) validateVisit();
}

// A class or party size chosen on the card: the price follows it at once
function afterFlightPick() {
  booking.total = trip.shared && !(has(booking.cabin) && has(booking.guests)) ? null : fareTotal(booking.guests, booking.cabin);
  if (!booking.payment.paid) booking.payment.dueNow = dueFor(booking.total);
  if (picking) picking.dirty = true;
  renderProperty();
  renderState();
  if ($('.visit__pick[aria-invalid="true"]')) validateVisit();
}

/* Table: time and guests the booking came without — the guest picks them here */
function renderVisitPicks() {
  $('#visit-time').hidden = ask.time;
  $('#visit-time-pick').hidden = !ask.time;
  if (ask.time) renderPick($('#visit-time-pick'), booking.time);
  else $('#visit-time').textContent = clock(booking.time);
  $('#visit-guests').hidden = ask.guests;
  $('#visit-guests-pick').hidden = !ask.guests;
  if (ask.guests) renderPick($('#visit-guests-pick'), booking.guests);
  else $('#visit-guests').textContent = booking.guests.toLocaleString(locale());
}

/* ----------------------------------------------------------
   Picker: one popover for the time and the party size.
   A .pick button opens it; the button shows the value chosen,
   or a prompt while there is none.
   ---------------------------------------------------------- */
const ICONS = {
  date: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2.2" y="3.2" width="11.6" height="10.4" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M2.2 6.8h11.6M5.4 1.8v2.6M10.6 1.8v2.6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  time: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 4.8V8l2.2 1.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  guests: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="6" cy="5.5" r="2.4" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M1.8 13.2c.5-2.3 2.2-3.6 4.2-3.6s3.7 1.3 4.2 3.6M10.6 3.4a2.3 2.3 0 0 1 0 4.4M12.2 9.9c1 .6 1.7 1.7 2 3.3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  chevron: '<svg class="pick__chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6.2l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
ICONS.pax = ICONS.guests;
ICONS.class = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.2l1.6 7.3h5.2a1.6 1.6 0 0 1 1.6 1.6v2.7M4.6 13.8h7.8M7.2 6.4h3.6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// Parts of the day; the night runs past midnight, so 23:00 comes before 00:00
const DAY_PARTS = [['time.morning', 12, 24], ['time.day', 24, 34], ['time.evening', 34, 46], ['time.night', 46, 60]];
// Steppers share one popover; each kind brings its own limits, hint and labels
const STEP = {
  guests: { min: 1, max: MAX_GUESTS, maxKey: 'guests.max', label: 'visit.guests', less: 'guests.less', more: 'guests.more', pick: 'visit.pickGuests' },
  pax: { min: 1, max: MAX_PAX, maxKey: `${KIND}.paxMax`, label: `${KIND}.passengers`, less: `${KIND}.paxLess`, more: `${KIND}.paxMore`, pick: `${KIND}.pickPax`, fmt: (n) => n.toLocaleString(locale()) },
};

if (KIND === 'flight') STEP.class = { label: 'flight.class', pick: 'flight.pickClass', fmt: className };

function renderPick(btn, value) {
  const kind = btn.dataset.picker;
  const set = has(value);
  const cfg = STEP[kind];
  const label = kind === 'time' ? t('visit.time') : t(cfg.label);
  const prompt = kind === 'time' ? t('visit.pickTime') : t(cfg.pick);
  const text = !set ? prompt : kind === 'time' ? clock(value) : cfg.fmt && !(kind === 'pax' && !btn.classList.contains('pick--field')) ? cfg.fmt(value) : value.toLocaleString(locale()); // on the card the party is a large number
  btn.classList.toggle('pick--empty', !set);
  const lead = !set ? ICONS[kind] ?? '' : '';
  btn.innerHTML = `${lead}<span class="pick__value">${esc(text)}</span>${ICONS.chevron}`;
  btn.setAttribute('aria-label', `${label}: ${text}`);
}

// Which button opened the picker, and what its choice does
let picking = null; // { btn, kind, value, apply(v) }

function pickerTarget(btn) {
  if (btn === $('#time-select')) return { value: cal.time, apply: (v) => { cal.time = v; $('#change-error').hidden = true; renderPick(btn, v); } };
  // Transfer card picks fill the booking on the spot, mirroring the restaurant's visit picks
  if (KIND === 'transfer' && btn.dataset.picker === 'time') return { value: booking.time, apply: (v) => { booking.time = v; afterTransferPick(); } };
  if (btn.dataset.picker === 'class') return { value: booking.cabin, apply: (v) => { booking.cabin = v; afterFlightPick(); } };
  if (KIND === 'flight' && btn.dataset.picker === 'pax') return { value: booking.guests, apply: (v) => { booking.guests = v; afterFlightPick(); } };
  if (btn.dataset.picker === 'pax') return { value: booking.guests, apply: (v) => { booking.guests = v; afterTransferPick(); } };
  if (btn.dataset.picker === 'time') return { value: booking.time, apply: (v) => { booking.time = v; renderVisitPicks(); if ($('#visit-time-pick').ariaInvalid === 'true') validateVisit(); } };
  return {
    value: booking.guests,
    apply: (v) => {
      booking.guests = v;
      nights = unitsOf();
      renderVisitPicks();
      if ($('#visit-guests-pick').ariaInvalid === 'true') validateVisit();
      syncSticky();
    },
  };
}

function openPicker(btn) {
  const pop = $('#picker');
  // Inside a modal dialog the popover must live in it, or the dialog makes it inert
  const host = btn.closest('dialog') ?? document.body;
  if (pop.parentElement !== host) host.append(pop);
  if (picking?.dirty) saveChange(); // switched straight from another pick
  picking = { btn, kind: btn.dataset.picker, ...pickerTarget(btn) };
  renderPicker();
  pop.showPopover();
  placePicker();
  // Opened below the fold: bring all of it into view
  if (pop.style.top) {
    const lack = pop.getBoundingClientRect().bottom + 8 - innerHeight;
    if (lack > 0) scrollPageBy(lack);
  }
  (pop.querySelector('[aria-pressed="true"], input:checked') ?? pop.querySelector('input[type="radio"]') ?? pop.querySelector('.chip, [data-step="1"]'))?.focus({ preventScroll: true });
}

function renderPicker() {
  if (!picking) return;
  const { kind, value } = picking;
  if (kind === 'time') {
    $('#picker-title').textContent = t('visit.time');
    const chip = (v, label) => `<button class="chip" type="button" data-value="${v}" aria-pressed="${v === value}">${esc(label)}</button>`;
    $('#picker-body').innerHTML = DAY_PARTS.map(([key, from, to]) => {
      const slots = Array.from({ length: to - from }, (_, i) => SLOTS[(from + i) % 48]);
      return `<div class="picker__group"><span class="picker__label">${esc(t(key))}</span><div class="picker__chips">${slots.map((v) => chip(v, clock(v))).join('')}</div></div>`;
    }).join('');
  } else if (kind === 'class') {
    $('#picker-title').textContent = t('flight.class');
    // Each class with the total it gives for the party chosen so far
    const price = (c) => (has(askedFor(booking.guests, c)) ? `<span class="option__hint">${esc(money(askedFor(booking.guests, c)))}</span>` : '');
    $('#picker-body').innerHTML = `<div class="options" role="radiogroup" aria-labelledby="${$('#picker-title').id}">${classesOnSale().map((c) => `<label class="option"><input type="radio" name="cabin" value="${c}"${c === value ? ' checked' : ''}><span class="option__text"><span class="option__name">${esc(className(c))}</span>${price(c)}</span></label>`).join('')}</div>`;
  } else {
    const cfg = STEP[kind] ?? STEP.guests;
    $('#picker-title').textContent = t(cfg.label);
    const n = value ?? 0;
    $('#picker-body').innerHTML = `
      <div class="stepper stepper--lg">
        <button class="stepper__btn" type="button" data-step="-1" aria-label="${esc(t(cfg.less))}"${n <= cfg.min ? ' disabled' : ''}>−</button>
        <input class="input stepper__value" type="number" min="${cfg.min}" max="${cfg.max}" inputmode="numeric" value="${cfg.min === 0 ? n : n || ''}" placeholder="—" aria-label="${esc(t(cfg.label))}">
        <button class="stepper__btn" type="button" data-step="1" aria-label="${esc(t(cfg.more))}"${n >= cfg.max ? ' disabled' : ''}>+</button>
      </div>
      <p class="picker__hint" role="status"${n >= cfg.max ? '' : ' hidden'}>${esc(t(cfg.maxKey, { count: cfg.max }))}</p>`;
  }
}

// Under the button, or above it when there is no room; a bottom sheet on phones (CSS)
function placePicker() {
  const pop = $('#picker');
  if (!picking || !pop.matches(':popover-open')) return;
  if (matchMedia('(max-width: 560px)').matches) {
    pop.style.top = pop.style.left = '';
    return;
  }
  const r = picking.btn.getBoundingClientRect();
  const { width, height } = pop.getBoundingClientRect();
  const gap = 8;
  // Below the button. On the page a short viewport scrolls to make room (openPicker), so it still counts as fitting;
  // above only when there is no way to fit it below
  const lack = r.bottom + gap + height + gap - innerHeight;
  const room = pop.parentElement === document.body ? document.documentElement.scrollHeight - innerHeight - scrollY : 0;
  const below = lack <= 0 || (lack <= room + 1 && r.top - lack >= gap);
  const top = below ? r.bottom + gap : Math.max(gap, r.top - gap - height);
  // The class list is wide: it lines up with the start of its button instead of hanging off the card
  const start = document.documentElement.dir === 'rtl' ? r.right - width : r.left;
  const at = picking.btn.dataset.picker === 'class' ? start : r.left + r.width / 2 - width / 2;
  const left = Math.min(Math.max(gap, at), innerWidth - width - gap);
  Object.assign(pop.style, { top: `${top}px`, left: `${left}px` });
}

function bindPicker() {
  if (!TABLEISH && KIND !== 'flight') return;
  const pop = $('#picker');
  // Clicking the field that opened the picker light-dismisses it; note that here so the
  // click below does not immediately reopen it ("won't close" otherwise)
  let reopenGuard = null;
  document.addEventListener('pointerdown', (e) => {
    const btn = e.target.closest('.pick');
    reopenGuard = btn && picking && picking.btn === btn && pop.matches(':popover-open') ? btn : null;
  }, true);
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.pick');
    if (!btn) return;
    if (reopenGuard === btn) { reopenGuard = null; return; }
    // Time and passengers edit on the spot; the pickup date opens the full editor (calendar)
    if (btn.dataset.picker) openPicker(btn);
  });
  pop.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    const step = e.target.closest('[data-step]');
    const cfg = STEP[picking?.kind] ?? STEP.guests;
    if (chip) {
      picking.apply(picking.kind === 'time' ? chip.dataset.value : Number(chip.dataset.value));
      pop.hidePopover();
    } else if (step) {
      const n = Math.min(cfg.max, Math.max(cfg.min, (picking.value ?? 0) + Number(step.dataset.step)));
      picking.value = n;
      picking.apply(n);
      renderPicker();
      pop.querySelector(`[data-step="${step.dataset.step}"]:not(:disabled)`)?.focus();
    }
  });
  // A class: arrow keys move the choice and keep the picker open, a click or tap also closes it
  pop.addEventListener('change', (e) => { if (e.target.name === 'cabin' && picking) picking.apply(e.target.value); });
  pop.addEventListener('click', (e) => {
    if (e.target.name !== 'cabin' || !e.detail || !picking) return;
    picking.apply(e.target.value);
    pop.hidePopover();
  });
  pop.addEventListener('input', (e) => {
    const cfg = STEP[picking?.kind] ?? STEP.guests;
    const raw = Number.parseInt(e.target.value, 10);
    if (!Number.isFinite(raw)) return;
    const n = Math.min(cfg.max, Math.max(cfg.min, raw));
    // Above the online limit: the number stops at it and the hint says why
    if (raw > cfg.max) e.target.value = cfg.max;
    pop.querySelector('.picker__hint').hidden = n < cfg.max;
    picking.value = n;
    picking.apply(n);
    pop.querySelector('[data-step="-1"]').disabled = n <= cfg.min;
    pop.querySelector('[data-step="1"]').disabled = n >= cfg.max;
  });
  pop.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('input')) {
      e.preventDefault();
      if (e.target.name === 'cabin') picking?.apply(e.target.value);
      pop.hidePopover();
    }
  });
  pop.addEventListener('toggle', (e) => {
    if (e.newState === 'closed' && picking) {
      if (picking.dirty) saveChange(); // one write per visit to the picker
      picking.btn.focus({ preventScroll: true });
      picking = null;
    }
  });
  addEventListener('resize', placePicker);
  addEventListener('scroll', placePicker, { capture: true, passive: true });
}

// Each picker still empty gets its message right under it; returns the first one
function validateVisit() {
  let picks;
  if (KIND === 'table') {
    picks = [
      [$('#visit-time-pick'), $('#time-error'), ask.time && !has(booking.time), 'error.time'],
      [$('#visit-guests-pick'), $('#guests-error'), ask.guests && !has(booking.guests), 'error.guests'],
    ];
  } else if (KIND === 'transfer') {
    picks = [
      [$('#fact-date-pick'), $('#fact-date-error'), ask.when && !has(booking.checkIn), 'error.date'],
      [$('#fact-time-pick'), $('#fact-time-error'), ask.time && !has(booking.time), 'error.time'],
      [$('#passengers-pick'), $('#passengers-error'), ask.pax && !has(booking.guests), 'error.pax'],
    ];
  } else if (KIND === 'flight') {
    picks = [
      [$('#class-pick'), $('#class-error'), !has(booking.cabin), 'error.class'],
      [$('#passengers-pick'), $('#passengers-error'), !has(booking.guests), 'error.pax'],
    ];
  } else return null;
  picks.forEach(([btn, error, missing, key]) => {
    btn.setAttribute('aria-invalid', String(missing));
    // The text stays while the error slides away
    if (missing) error.textContent = t(key);
    error.hidden = !missing;
    if (missing) btn.setAttribute('aria-describedby', error.id);
    else btn.removeAttribute('aria-describedby');
  });
  return picks.find((p) => p[2])?.[0] ?? null;
}

function bindVisit() {
  bindPicker();
}

/* ==========================================================
   Guest details form — prefilled from the import
   ========================================================== */
const form = () => $('#guest-form');
let dialIso = null;

function setDial(iso) {
  dialIso = iso;
  // Country is derived from the phone's country code
  if (iso && form().country.querySelector(`option[value="${iso.toUpperCase()}"]`)) form().country.value = iso.toUpperCase();
  $('#dial-flag').hidden = !iso;
  if (iso) $('#dial-flag').src = flagUrl(iso);
  $('#dial-code').textContent = iso ? `+${ISO_DIAL[iso]}` : '+';
  if (typeof renderGateway === 'function' && booking.payment) renderGateway();
}

function renderCountries() {
  const f = form();
  const current = f.country.value || (dialIso ? dialIso.toUpperCase() : booking.booker.country || '');
  const list = Object.keys(ISO_DIAL)
    .map((iso) => ({ iso, name: regionName(iso) }))
    .sort((a, b) => a.name.localeCompare(b.name, locale()));
  f.country.innerHTML =
    `<option value="">—</option>` + list.map((c) => `<option value="${c.iso.toUpperCase()}">${esc(c.name)}</option>`).join('');
  f.country.value = current;

  $('#menu-dial').innerHTML = list
    .map(
      (c) => `<button class="menu__item" type="button" role="menuitemradio" aria-checked="${c.iso === dialIso}" data-dial="${c.iso}"><img class="menu__flag" src="${flagUrl(c.iso)}" alt="">${esc(c.name)}<span class="menu__code">+${ISO_DIAL[c.iso]}</span></button>`,
    )
    .join('');
}

function fillForm() {
  const f = form();
  const b = booking.booker;
  if (knownEmail === null) {
    knownEmail = b.email ?? '';
    [b.firstName, b.lastName, booking.guest?.firstName, booking.guest?.lastName].forEach((n) => has(n) && knownNames.add(n.trim()));
  }
  f.email.value = b.email ?? '';
  f.firstName.value = b.firstName ?? '';
  f.lastName.value = b.lastName ?? '';
  const { iso, national } = parsePhone(b.phone);
  setDial(iso ?? (b.country ? b.country.toLowerCase() : null));
  f.phone.value = national;
  f.comment.value = booking.comment ?? '';
  // A country the guest chose for themselves wins over the one derived from the phone above
  const saved = booking.booker.country ? booking.booker.country.toUpperCase() : '';
  if (saved && f.country.querySelector(`option[value="${saved}"]`)) f.country.value = saved;
}

/* ----------------------------------------------------------
   What the guest may type. Fields refuse characters that can never
   be right; the rest is checked when the field is left or sent.
   ---------------------------------------------------------- */
// A mailbox address: Latin letters, digits, . _ - only, no double or edge dots, a domain with a letter TLD.
// The address the booking came with is kept as it is: the guest did not type it here and must not be stopped by it.
let knownEmail = null;
const knownNames = new Set(); // the same for names
const EMAIL_LOCAL = /^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*$/;
const localOk = (v, local) => local.length <= EMAIL_MAX.local && (v === knownEmail || EMAIL_LOCAL.test(local));
const EMAIL_DOMAIN = /^(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,24}$/;
// Mail providers guests use most; a domain one or two letters off one of them is a typo
const MAIL_DOMAINS = ['gmail.com', 'googlemail.com', 'hotmail.com', 'outlook.com', 'live.com', 'msn.com', 'yahoo.com', 'icloud.com', 'me.com', 'aol.com', 'proton.me', 'protonmail.com', 'gmx.de', 'gmx.net', 'web.de', 't-online.de', 'mail.ru', 'yandex.ru', 'orange.fr', 'free.fr', 'libero.it', 'hotmail.co.uk', 'yahoo.co.uk', 'btinternet.com', 'qq.com', '163.com', 'naver.com'];
const TLD_TYPOS = { con: 'com', cmo: 'com', comm: 'com', vom: 'com', xom: 'com', cpm: 'com', ocm: 'com', ent: 'net', nte: 'net', ogr: 'org', rog: 'org' };

function editDistance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cur = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
  }
  return row[b.length];
}

// '' when fine, 'chars' when a character is not allowed, 'format' when it can't be an address, or the address the guest likely meant
function emailIssue(v) {
  if (v !== knownEmail && EMAIL_STRAY.test(v)) return 'chars';
  const at = v.lastIndexOf('@');
  if (at < 1 || v.length > EMAIL_MAX.total) return 'format';
  const local = v.slice(0, at);
  const domain = v.slice(at + 1).toLowerCase();
  if (!localOk(v, local) || !EMAIL_DOMAIN.test(domain)) return 'format';
  if (MAIL_DOMAINS.includes(domain)) return '';
  const close = MAIL_DOMAINS.find((d) => Math.abs(d.length - domain.length) <= 2 && editDistance(d, domain) <= (d.length > 6 ? 2 : 1));
  if (close) return `${local}@${close}`;
  const tld = domain.split('.').pop();
  if (TLD_TYPOS[tld]) return `${local}@${domain.slice(0, -tld.length)}${TLD_TYPOS[tld]}`;
  return '';
}

// Names: letters of any script, with single spaces, hyphens, apostrophes or dots between them
const NAME_OK = /^[\p{L}\p{M}]+(?:(?:[ '’-]|\. ?)[\p{L}\p{M}]+)*\.?$/u;
// 15 digits after the country code: more than any ordinary number, for the unusual ones
const phoneDigits = () => ({ min: 6, max: 15 });

// Spaces out, the domain in lower case: Name@GMAIL.com → Name@gmail.com
const tidyEmail = (v) => {
  const s = v.replace(/\s/g, '');
  const at = s.lastIndexOf('@');
  return at < 0 ? s : s.slice(0, at + 1) + s.slice(at + 1).toLowerCase();
};

function fieldError(input) {
  const v = input.value.trim();
  // One way to reach the guest is enough: email or phone
  const noContact = !form().email.value.trim() && !form().phone.value.trim();
  if (input.name === 'email') {
    if (!v) return noContact ? t('error.contact') : '';
    const issue = emailIssue(v);
    return !issue ? '' : issue === 'chars' ? t('error.emailChars') : issue === 'format' ? t('error.email') : { text: t('error.emailTypo', { email: '\u0000' }), fix: issue };
  }
  if (input.name === 'country') return v ? '' : t('error.country');
  if (input.name === 'phone') {
    if (!v) return noContact ? t('error.contact') : '';
    if (v.startsWith('+')) return t('error.phoneNumber');
    const n = v.replace(/\D/g, '').length;
    const { min, max } = phoneDigits();
    return n >= min && n <= max ? '' : t('error.phoneLength', { min, max });
  }
  if (input.required && !v) return t('error.required');
  if (input.hasAttribute('data-name') && v && !NAME_OK.test(v)) return t('error.name');
  if (input.hasAttribute('data-name') && nameLooksOdd(v) && !knownNames.has(v)) return t('error.nameOdd');
  return '';
}

// msg: text, or { text, fix } — text with \u0000 where the suggested address goes, as a button that applies it
function showError(input, msg) {
  const holder = input.name === 'phone' ? $('#phone-group') : input;
  const error = input.closest('.field').querySelector('.field-error');
  holder.setAttribute('aria-invalid', String(Boolean(msg)));
  if (msg?.fix) {
    const [before, after = ''] = msg.text.split('\u0000');
    error.replaceChildren(before, Object.assign(document.createElement('button'), { type: 'button', className: 'field-error__fix', textContent: msg.fix, onclick: () => { input.value = msg.fix; showError(input, ''); save(); input.focus(); } }), after);
  } else if (msg) {
    error.textContent = msg; // with no message the old text stays while the error slides away
  }
  error.hidden = !msg;
  if (msg) {
    error.id ||= `err-${input.name}`;
    input.setAttribute('aria-describedby', error.id);
  } else {
    input.removeAttribute('aria-describedby');
  }
}

function save() {
  const f = form();
  booking.booker = {
    email: f.email.value.trim(),
    firstName: f.firstName.value.trim(),
    lastName: f.lastName.value.trim(),
    country: f.country.value || null,
    phone: f.phone.value.trim() && dialIso ? `+${ISO_DIAL[dialIso]} ${f.phone.value.trim()}` : f.phone.value.trim() || null,
  };
  booking.comment = f.comment.value.trim();
  persistForm(); // keep the guest's own data on the server, so a reload brings it back
}

// A well-formed address (same rule the form uses), so a half-typed one is skipped and the rest still saves
function emailOk(v) {
  const at = v.lastIndexOf('@');
  if (at < 1) return false;
  const local = v.slice(0, at);
  return localOk(v, local) && EMAIL_DOMAIN.test(v.slice(at + 1));
}

// The whole form as the backend takes it: row fields (name/email/phone) ride edits; the rest is page state
function formPayload() {
  const f = form();
  const full = (a, b) => [a, b].map((s) => s.trim()).filter(Boolean).join(' ');
  const email = f.email.value.trim();
  const p = {
    name: full(f.firstName.value, f.lastName.value),
    phone: booking.booker.phone || '',
    country: (f.country.value || '').toLowerCase(),
    who: 'self',
    guest_name: '',
    comment: f.comment.value.trim(),
  };
  if (!email || emailOk(email)) p.email = email; // skip a half-typed address, not the rest
  return p;
}

// Saved debounced: a burst of edits across fields becomes one request; a throttled save retries once
let formTimer = null;
function persistForm() {
  if (!LINK) return;
  clearTimeout(formTimer);
  formTimer = setTimeout(async () => {
    const res = await postBooking('/booking/change', { change: formPayload() }).catch(() => null);
    if (res && res.data && res.data.ok === false) {
      setTimeout(() => postBooking('/booking/change', { change: formPayload() }).catch(() => {}), 1500);
    }
  }, 900);
}

// A likely email typo stops the first send only: the guest sees the suggestion and may keep their address
let typoShownFor = null;
function validateAll() {
  const fields = $$('input[required], select[required], [data-contact], [data-name]', form()).filter((el) => !el.closest('[hidden]'));
  let first = null;
  fields.forEach((el) => {
    const msg = fieldError(el);
    showError(el, msg);
    const blocks = msg && !(msg.fix && typoShownFor === el.value.trim());
    if (msg?.fix) typoShownFor = el.value.trim();
    if (blocks && !first) first = el;
  });
  return first;
}

function bindForm() {
  const f = form();
  f.addEventListener('change', (e) => {
    if (e.target.name === 'email') e.target.value = tidyEmail(e.target.value);
    if (e.target.hasAttribute('data-name')) e.target.value = e.target.value.trim().replace(/[ '’.-]+$/, (m) => (m.trim() === '.' ? '.' : ''));
    if (e.target.matches('input[required], select[required], [data-contact], [data-name]')) showError(e.target, fieldError(e.target));
    if (e.target.name === 'country' && f.country.value && !dialIso) setDial(f.country.value.toLowerCase());
    if (e.target.name === 'country') renderGateway();
    save();
  });
  // Clear an error as soon as the field becomes valid
  f.addEventListener('input', (e) => {
    // What can never be right doesn't get in, and a full field takes no more (ui.js)
    const el = e.target;
    const stray = guardInput(e, phoneDigits().max);
    if (el.name === 'email') {
      if (stray) return showError(el, t('error.emailChars'));
      if (el.closest('.field').querySelector('.field-error').textContent === t('error.emailChars')) showError(el, '');
    }
    // A wrong character or a run like "fff" is marked at once, as in the email
    if (el.hasAttribute('data-name')) {
      if (stray) return showError(el, t('error.name'));
      if (nameLooksOdd(el.value.trim()) && fieldError(el)) return showError(el, fieldError(el));
    }
    // Filling one contact clears the "email or phone" message on the other
    if (e.target.matches('[data-contact]')) {
      $$('[data-contact]', f).forEach((el) => {
        if (!el.closest('.field').querySelector('.field-error').hidden && !fieldError(el)) showError(el, '');
      });
    }
    if (e.target.getAttribute('aria-invalid') === 'true' || $('#phone-group').getAttribute('aria-invalid') === 'true') {
      if (!fieldError(e.target)) showError(e.target, '');
    }
  });

  $('#menu-dial').addEventListener('beforetoggle', (e) => {
    if (e.newState !== 'open') return;
    renderCountries();
    placeMenu($('#menu-dial'), $('#dial-btn'), 'left');
  });
  $('#menu-dial').addEventListener('toggle', (e) => {
    const menu = $('#menu-dial');
    const item = $('[aria-checked="true"]', menu);
    if (e.newState === 'open' && item) menu.scrollTop = item.offsetTop - menu.clientHeight / 2;
  });
  $('#menu-dial').addEventListener('click', (e) => {
    const iso = e.target.closest('[data-dial]')?.dataset.dial;
    if (!iso) return;
    setDial(iso);
    $('#menu-dial').hidePopover();
    if (f.phone.value.trim()) showError(f.phone, fieldError(f.phone)); // another code, another length
    f.phone.focus();
    save();
  });

  // "Confirm reservation" submits this form
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    if (state !== 'awaiting') return;
    const visit = validateVisit();
    const invalid = visit || validateAll();
    if (invalid) {
      scrollToEl(invalid);
      invalid.focus({ preventScroll: true });
      return;
    }
    save();
    confirmReservation();
  });
}

/* ==========================================================
   Share the trip: a link to an empty booking of the same trip, with a booking ID of its own.
   Never this page's address: that one opens the guest's own booking.
   Production: POST /booking/share → { url }
   ========================================================== */
let shareLink = null; // asked for once, so a second press copies at once
async function getShareLink() {
  if (!LINK) {
    const url = new URL(location.pathname, location.origin);
    url.search = new URLSearchParams({ check: previewCheck, theme, data: dataset, share: '1' });
    return url.href;
  }
  const { status, data } = await postBooking('/booking/share', {});
  if (status !== 200 || !/^https:\/\//.test(data?.url ?? '')) throw new Error('no link');
  return data.url;
}
async function shareTrip() {
  try {
    shareLink ??= await getShareLink();
    // A phone has its own share sheet; elsewhere the link is copied
    if (navigator.share && matchMedia('(pointer: coarse)').matches) return await navigator.share({ title: hotel.name ?? document.title, url: shareLink });
    await navigator.clipboard.writeText(shareLink);
    toast('toast.linkCopied');
  } catch (e) {
    if (e.name !== 'AbortError') toast('toast.shareFailed'); // AbortError: the guest closed the share sheet
  }
}

/* ==========================================================
   Support chat
   ========================================================== */
const chat = [];
function renderChat() {
  $('#chat').innerHTML = chat
    .map((m) => `<div class="msg msg--${m.from}${m.typing ? ' msg--typing' : ''}">${m.key ? t(m.key) : esc(m.text)}</div>`)
    .join('');
  $('#chat').scrollTop = $('#chat').scrollHeight;
}

// New support message sound. Browsers play it only once the guest has interacted with the page.
const notifySound = Object.assign(new Audio('sounds/notify.mp3'), { preload: 'auto' });
function chime() {
  notifySound.currentTime = 0;
  notifySound.play().catch(() => {});
}

// A message from support: Production — pushed by the backend. It opens the chat and rings,
// unless the guest already has the chat open in front of them.
// Each real (non-typing) message is appended to the server, so the whole dialog survives a reload (the owner 2026-12-20)
function persistMsg(m) {
  if (!LINK || !m || m.typing) return;
  postBooking('/booking/change', { change: { chat_add: m.key ? { from: m.from, key: m.key } : { from: m.from, text: m.text || '' } } }).catch(() => {});
}

function receive(message) {
  const m = { from: 'agent', ...message };
  chat.push(m);
  persistMsg(m);
  renderChat();
  const watching = $('#support').matches(':popover-open') && document.visibilityState === 'visible';
  if (!watching) chime();
  if (!$('#support').matches(':popover-open')) $('#support').showPopover();
}

function send(text) {
  // The guest message is kept and sent to the backend (persistMsg → /booking/change), which forwards it to the
  // operator's support chat. No fake agent auto-reply (the owner 2026-12-21).
  chat.push({ from: 'me', text });
  persistMsg({ from: 'me', text });
  renderChat();
}

function bindChat() {
  const composer = $('#composer');
  composer.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = composer.message.value.trim();
    if (!text) return composer.message.focus();
    composer.message.value = '';
    send(text);
  });
  $('#attach').addEventListener('click', () => $('#attach-file').click());
  $('#attach-file').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) send(t('support.file', { name: file.name }));
    e.target.value = '';
  });
  $('#support').addEventListener('toggle', (e) => {
    supOpen = e.newState === 'open'; // the operator sees «💬 Окно ТП открыто» / «🚪 Окно ТП закрыто»
    if (supOpen) composer.message.focus();
    logAct('ping'); // report the window state right away, not only on the next 45s beat
  });
}

/* ==========================================================
   State: awaiting → confirmed / change_requested / cancelled
   ========================================================== */
let state = previewState;

const STATUS = {
  awaiting: ['status.awaiting', 'wait'],
  confirmed: ['status.confirmed', 'ok'],
  change_requested: ['status.change', 'info'],
  cancelled: ['status.cancelled', 'danger'],
};

function renderState() {
  const [key, tone] = STATUS[state];
  $('#status-pill').textContent = t(key);
  $('#status-pill').className = `pill pill--${tone}`;
  $('#status-title').textContent = t(`${key}.title`);
  $('#applied-pill').hidden = !booking.changed || state === 'cancelled';

  const { method, dueNow, gateways } = booking.payment;
  const url = gateways && gateway ? gateways[gateway]?.url : null;
  const canPay = state === 'confirmed' && method !== 'at_property' && has(url) && !booking.payment.paid;

  $('#btn-confirm').hidden = state !== 'awaiting';
  $('#btn-pay').hidden = !canPay;
  if (canPay) {
    $('#btn-pay').href = url;
    $('#btn-pay').textContent = has(dueNow) ? t('btn.pay', { amount: money(dueNow) }) : t('btn.goPay');
  }
  $('#btn-share').hidden = state === 'cancelled';
  $('#btn-cancel').hidden = state === 'cancelled' || (trip.shared && state === 'awaiting'); // nothing booked yet
  $('#btn-reinstate').hidden = state !== 'cancelled';
  [...form().elements].forEach((el) => (el.disabled = state === 'cancelled'));
  if (KIND === 'flight') renderFacts(); // picks or plain values, by the state
  renderGateway();
  renderPayAlert();
  syncSticky();
}

/* Phone: sticky confirm bar while the panel's button is off-screen */
let confirmInView = true;
function syncSticky() {
  $('#sticky-cta').hidden = state !== 'awaiting' || confirmInView;
  const deposit = KIND === 'table' || depositOnly();
  $('#sticky-label').textContent = deposit ? t('pay.depositLabel') : KIND === 'flight' ? t('pdf.total') : KIND === 'transfer' ? t('transfer.priceLabel') : tp(UNIT, nights);
  $('#sticky-total').textContent = has(panelTotal()) ? money(panelTotal()) : '—';
}
function bindSticky() {
  new IntersectionObserver(([entry]) => {
    confirmInView = entry.isIntersecting;
    syncSticky();
  }).observe($('#btn-confirm'));
}

let gateway = null;
let gatewayChosen = false;
let payMethod = 'card';

function renderGateway() {
  const { gateways = {}, method, paid } = booking.payment;
  const options = Object.keys(gateways);
  const choosing = method !== 'at_property' && !paid && state === 'awaiting';
  $('#gateway').hidden = !choosing || options.length < 2;
  $('#method').hidden = !choosing;
  // When there is nothing to choose, say how the stay is paid
  const note = method === 'at_property' ? t('method.at_property') : paid ? t('pay.paidNote', { amount: money(booking.payment.dueNow) }) : '';
  $('#pay-note').textContent = note;
  $('#pay-note').hidden = !note || state === 'cancelled';
  // The gateway recommended for the guest's country is picked for them until they choose another
  const country = (form().country.value || booking.booker.country || '').toLowerCase();
  const recommended = options.find((g) => gateways[g].recommendedFor?.includes(country));
  if (!gatewayChosen || !options.includes(gateway)) gateway = recommended ?? options[0];
  $$('#gateway input').forEach((el) => {
    el.closest('label').hidden = !options.includes(el.value);
    el.closest('label').querySelector('.option__badge').hidden = el.value !== recommended;
    el.checked = el.value === gateway;
  });
  // Only the methods this gateway supports; fall back to the first one
  const methods = gateways[gateway]?.methods ?? ['card'];
  if (!methods.includes(payMethod)) payMethod = methods[0];
  $$('#method .tile').forEach((tile) => (tile.hidden = !methods.includes(tile.dataset.method)));
  $$('#method input').forEach((el) => (el.checked = el.value === payMethod));
  // The gateway decides whether the sum goes in one payment
  renderPayAlert();
}

// Shown above the total when the provider's page closed without a payment
let payError = null; // 'pay.interrupted' | 'pay.declined'
let depositNoteOff = false; // after a payment error the deposit note stays away until reload
function renderPayAlert() {
  const { paid, method, dueNow, gateways } = booking.payment;
  // The chosen gateway takes less than is due in one payment: it is charged in parts
  const limit = gateways?.[gateway]?.maxAmount;
  const split = has(limit) && has(dueNow) && dueNow > limit && method !== 'at_property' && !paid && ['awaiting', 'confirmed'].includes(state);
  const deposit = !depositNoteOff && depositOnly() && state === 'awaiting' && !paid;
  // Money received (webhook): stays until the guest cancels
  const done = paid && !payError && state !== 'cancelled';
  const el = $('#pay-alert');
  el.hidden = !payError && !split && !deposit && !done;
  el.classList.toggle('pay-alert--ok', done);
  el.classList.toggle('pay-alert--note', !payError && (split || deposit));
  // Text comes from the key each render, so a language change translates it too
  if (payError) el.textContent = t(payError);
  // Without an email there is no letter to promise
  else if (done) el.textContent = [t('pay.done'), has(booking.booker.email) ? t('pay.doneEmail') : ''].filter(Boolean).join(' ');
  // The note names the deposit of one passenger; the panel shows it for the whole party
  else el.textContent = [deposit ? t('pay.minDeposit', { amount: money(depositFor(1, booking.cabin)) }) : '', split ? t('pay.split', { amount: money(limit) }) : ''].filter(Boolean).join(' ');
}
// Scrolls so the note above the total and the Next step button are both on screen;
// on a short screen the button wins: it is what the guest needs next
function revealActions() {
  const top = $('#pay-alert').getBoundingClientRect().top;
  const btn = $$('#actions .btn').find((b) => !b.hidden);
  const bottom = (btn ?? $('#pay-alert')).getBoundingClientRect().bottom;
  // Already fully on screen (desktop: the panel sits beside the page) — show the note in place, don't scroll
  if (top >= 0 && bottom <= innerHeight) return;
  const gap = 24;
  const y = bottom - top + gap * 2 <= innerHeight ? top - gap : bottom - innerHeight + gap;
  scrollPageBy(y);
}
function showPayAlert(key) {
  payError = key;
  depositNoteOff = true;
  renderPayAlert();
  revealActions();
}

// Another method or gateway is a new try: the failed-payment message goes away
function clearPayError() {
  if (!payError) return;
  payError = null;
  renderPayAlert();
}

let payDeclined = false;
function openPayment() {
  payDeclined = false;
  payError = null;
  renderPayAlert();
  // The Stripe URL already carries the amount; we pass nothing
  // Production: the backend creates the Stripe session for this gateway + method and returns its URL
  // Resolve against the document base (served pages carry <base href="/">), not the deep guest path in location.href,
  // so a relative provider URL is not read as a booking path (…/h/pay-demo.html → not found)
  const url = new URL(booking.payment.gateways[gateway].url, document.baseURI);
  url.searchParams.set('method', payMethod);
  url.searchParams.set('theme', theme);  // so the provider loader (pay-demo.html) matches the booking theme
  payLoading(true); // a spinner until the provider page is in, never a flash of a blank/not-found frame
  $('#pay-frame').src = url.href;
  // Non-modal (show, not showModal): a modal dialog makes the rest of the page inert, so the guest could not reach
  // the support launcher while paying. body.paying dims the page and lifts the sheet; support stays interactive
  // (the owner 2026-12-21 — the client must always be able to reach the operator).
  $('#dlg-pay').show();
  document.body.classList.add('paying');
}

// The spinner over the payment frame while the provider page loads; a safety timer drops it if load never fires
let payLoadTimer = null;
function payLoading(on) {
  const el = $('#pay-loading');
  if (el) el.hidden = !on;
  $('#dlg-pay').setAttribute('aria-busy', String(on)); // tell assistive tech the frame is still loading
  clearTimeout(payLoadTimer);
  if (on && el) payLoadTimer = setTimeout(() => (el.hidden = true), 12000);
}

// The reservation document, in the page's own design: status and ID, the property card
// with the stay, the guest's details and the total. Nothing about what was paid.
function renderPdf() {
  const f = form();
  const name = [f.firstName.value, f.lastName.value].filter(Boolean).join(' ');
  const phone = f.phone.value ? `${dialIso ? '+' + ISO_DIAL[dialIso] + ' ' : ''}${f.phone.value}` : '';
  const comment = f.comment.value.trim();
  const [statusKey, tone] = STATUS[state];

  // The property card is the page's own, copied without ids, links and hidden parts
  const intro = $('.layout__intro').cloneNode(true);
  intro.classList.remove('layout__intro');
  intro.querySelectorAll('[hidden], a, .visit__error').forEach((el) => el.remove());
  // Pickers become plain values in the document (the clone keeps data-* but not live identity)
  intro.querySelectorAll('.pick').forEach((pick) => {
    const k = pick.dataset.picker;
    let text = null;
    if (pick.dataset.add === 'pickDate') text = dateOnly(booking.checkIn) || '—';
    else if (k === 'time') text = has(booking.time) ? clock(booking.time) : '—';
    else if (k === 'class') text = className(booking.cabin) ?? '—';
    else if (k === 'pax') text = has(booking.guests) ? booking.guests.toLocaleString(locale()) : '—';
    else if (k === 'guests') text = has(booking.guests) ? booking.guests.toLocaleString(locale()) : '—';
    if (text === null) { pick.remove(); return; } // an editing-only control, not part of the document
    const span = document.createElement('span');
    span.className = 'stay__day';
    span.textContent = text;
    pick.replaceWith(span);
  });
  intro.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
  // The renderer misplaces pseudo-elements: the line's end dots become real ones
  // The renderer loses an inline icon, a picture of it comes through; its colour has to be written into it
  const planes = intro.querySelectorAll('.stay__plane');
  document.querySelectorAll('.layout__intro .stay__plane').forEach((plane, i) => {
    const icon = plane.cloneNode(true);
    icon.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    icon.setAttribute('width', 48);
    icon.setAttribute('height', 48);
    icon.firstElementChild.setAttribute('fill', getComputedStyle(plane).color);
    const src = `data:image/svg+xml,${encodeURIComponent(icon.outerHTML)}`;
    planes[i]?.replaceWith(Object.assign(new Image(24, 24), { className: plane.getAttribute('class'), alt: '', src }));
  });
  intro.querySelectorAll('.stay__line, .route__line').forEach((el) => (el.innerHTML = '<i></i><i></i>'));

  const details = summaryRows([
    [t('row.name'), name], [t('row.email'), f.email.value], [t('row.phone'), phone],
  ]);
  const issued = t('pdf.issued', { date: fmt(new Date().toISOString().slice(0, 10), { day: 'numeric', month: 'long', year: 'numeric' }) });
  const doc = $('#pdf-doc');
  doc.innerHTML = `
    <section class="status">
      <div class="status__pills"><span class="pill pill--${tone}">${esc(t(statusKey))}</span>${booking.changed && state !== 'cancelled' ? `<span class="pill pill--applied"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.3l2.6 2.6L10 3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>${esc(t('status.applied'))}</span>` : ''}</div>
      <h1 class="status__title">${esc(t(`${statusKey}.title`))}</h1>
      <span class="booking-id status__id">${esc(booking.id)}</span>
    </section>
    <div class="pdf__intro"></div>
    <article class="card">
      <section class="card__section">
        <h2 class="card__title">${esc(t('details.title'))}</h2>
        <dl class="summary">${details}</dl>
      </section>
      ${comment ? `<section class="card__section"><h2 class="card__title">${esc(t('form.requests'))}</h2><p class="pdf__comment">${esc(comment)}</p></section>` : ''}
      <section class="card__section total">
        <span class="total__label">${esc(KIND === 'flight' ? t('pdf.total') : KIND === 'transfer' ? t('transfer.priceLabel') : t('price.total', { nights: nights > 0 ? tp(UNIT, nights) : '' }))}</span>
        <span class="total__value">${has(shownTotal()) ? money(shownTotal()) : '—'}</span>
      </section>
    </article>
    <p class="pdf__foot">${esc(issued)}</p>`;
  doc.querySelector('.pdf__intro').replaceWith(intro);
  // The renderer draws no-break spaces too wide; plain spaces look the same at this width
  const walker = document.createTreeWalker(doc, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) walker.currentNode.nodeValue = walker.currentNode.nodeValue.replace(/[\u00a0\u202f]/g, ' ');
  return doc;
}

// Loaded only when the guest asks for the PDF
const PDF_LIBS = [
  'https://cdn.jsdelivr.net/npm/html2canvas-pro@1.5.8/dist/html2canvas-pro.min.js',
  'https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js',
];
let pdfLibs;
const loadLib = (src) => new Promise((resolve, reject) => {
  const el = Object.assign(document.createElement('script'), { src, crossOrigin: 'anonymous' });
  el.onload = resolve;
  el.onerror = () => { pdfLibs = null; reject(new Error(`Failed to load ${src}`)); };
  document.head.append(el);
});
const loadPdfLibs = () => (pdfLibs ??= Promise.all(PDF_LIBS.map(loadLib)));

// Reservation PDF. Production: the backend renders it and passes its URL as booking.pdfUrl.
// The demo draws the document in the browser and saves it as a real PDF file.
// "Booking confirmation 7305128846 – Casa Alameda.pdf", in the guest's language
function pdfFileName() {
  const parts = [t('pdf.file'), booking.id, has(hotel.name) ? '– ' + hotel.name : ''];
  const name = parts.filter(Boolean).join(' ').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim();
  return name.slice(0, 120) + '.pdf';
}

async function downloadPdf() {
  const file = pdfFileName();
  if (booking.pdfUrl) {
    Object.assign(document.createElement('a'), { href: booking.pdfUrl, download: file }).click();
    return;
  }
  const btn = $('#btn-pdf');
  if (btn.disabled) return;
  btn.disabled = true;
  btn.setAttribute('aria-busy', 'true');
  const doc = renderPdf();
  doc.hidden = false;
  try {
    await Promise.all([loadPdfLibs(), document.fonts.ready]);
    // Canvas text takes font-variant-numeric from the canvas element's own CSS, so the canvas
    // sits in the page with lining figures — the ID and dates match the page
    const scale = 2;
    const canvas = Object.assign(document.createElement('canvas'), { className: 'pdf__canvas' });
    document.body.append(canvas);
    // Laid out as on a desktop screen whatever the device: media queries read windowWidth.
    // The canvas takes its size from that desktop layout, measured in the renderer's copy.
    await html2canvas(doc, {
      canvas, scale, useCORS: true, windowWidth: 1280,
      backgroundColor: getComputedStyle(document.body).backgroundColor,
      onclone: (copy) => {
        const el = copy.getElementById($('#pdf-doc').id); // ids may be scrambled per load; use the live one
        canvas.width = Math.ceil(el.offsetWidth * scale);
        canvas.height = Math.ceil(el.offsetHeight * scale);
      },
    });
    canvas.remove();
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const imgH = (canvas.height * pageW) / canvas.width;
    const img = canvas.toDataURL('image/jpeg', 0.92);
    const bg = getComputedStyle(doc).backgroundColor.match(/\d+/g).slice(0, 3).map(Number);
    const fill = () => { pdf.setFillColor(...bg); pdf.rect(0, 0, pageW, pageH, 'F'); };
    if (imgH <= pageH * 1.2) {
      // Up to a fifth too tall: shrink onto one page, centred on the page colour
      const h = Math.min(imgH, pageH);
      const w = (pageW * h) / imgH;
      fill();
      pdf.addImage(img, 'JPEG', (pageW - w) / 2, 0, w, h);
    } else {
      // A long document continues on the next page
      for (let y = 0; y < imgH; y += pageH) {
        if (y) pdf.addPage();
        fill();
        pdf.addImage(img, 'JPEG', 0, -y, pageW, imgH);
      }
    }
    pdf.save(file);
  } catch (err) {
    console.error(err);
    toast('toast.pdfFailed');
  } finally {
    doc.hidden = true;
    btn.disabled = false;
    btn.removeAttribute('aria-busy');
  }
}

function bindPayment() {
  $('#pay-close').addEventListener('click', () => $('#dlg-pay').close());
  $('#pay-frame').addEventListener('load', () => payLoading(false)); // the provider page is in — drop the spinner
  // A non-modal dialog does not close on Escape by itself — do it here while the sheet is up
  document.addEventListener('keydown', (e) => {
    // Escape with the chat open closes the chat only
    if (e.key === 'Escape' && document.body.classList.contains('paying') && !$('#support').matches(':popover-open')) $('#dlg-pay').close();
  });
  // Closed without a payment: either the guest left the provider's page, or the webhook said declined
  $('#dlg-pay').addEventListener('close', () => {
    document.body.classList.remove('paying');
    payLoading(false);
    $('#pay-frame').src = 'about:blank';
    if (!booking.payment.paid) showPayAlert(payDeclined ? 'pay.declined' : 'pay.interrupted');
  });
  // Production: Stripe → webhook → backend sets the status; the page learns it by
  // polling or a push. Demo: the stand-in page posts a message instead.
  addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.data?.type !== 'payment') return;
    if (e.data.status === 'failed') {
      payDeclined = true;
      $('#dlg-pay').close();
      return;
    }
    if (e.data.status === 'paid') paymentReceived();
  });
}

// The one place that turns the page into "paid": call it when the backend reports Stripe's webhook
function paymentReceived() {
  booking.payment.paid = true;
  payError = null;
  if ($('#dlg-pay').open) $('#dlg-pay').close();
  state = 'confirmed';
  renderState();
  toast('toast.paid');
  revealActions(); // the green message is above the total, bring it into view
}

function confirmReservation() {
  // Next step only opens the iframe modal; the confirmation happens on the provider's side and the status changes
  // on its webhook — that part is added later (the owner 2026-12-20). No local "confirmed" here.
  logAct('next'); // ⏭️ Next — into the operator's «Лог действий»
  openPayment();
}

function render() {
  applyI18n();
  renderLegal();
  // Before the visitor check: no data yet, only the bar and the check follow the language
  if (!booking) return renderTopbar(), renderGate();
  document.title = KIND === 'transfer' ? 'Transfer' : KIND === 'flight' ? 'Flight' : t('status.awaiting.title');
  renderTopbar();
  renderProperty();
  renderCountries();
  renderState();
  renderChat();
  // Messages already on screen follow the new language
  $$('input, select', form()).forEach((el) => { const err = el.closest('.field')?.querySelector('.field-error'); if (err && !err.hidden) showError(el, fieldError(el)); });
  if ($('.visit__pick[aria-invalid="true"]')) validateVisit();
  if (typeof renderGate === 'function') renderGate();
}

/* ==========================================================
   Actions
   ========================================================== */
function bind() {
  $('#booking-id-btn').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(booking.id);
      toast('toast.copied');
    } catch {
      toast('toast.copyFailed');
    }
  });
  const cancelForm = $('#dlg-cancel form');
  const showReasonError = (msg) => {
    let el = $('#reason-error');
    if (!el) {
      el = Object.assign(document.createElement('p'), { id: 'reason-error', className: 'field-error' });
      $('#reason-other').append(el);
    }
    el.textContent = msg;
    el.hidden = !msg;
    cancelForm.reasonText.setAttribute('aria-invalid', String(Boolean(msg)));
  };
  const syncReason = () => {
    const other = cancelForm.reason.value === 'other';
    $('#reason-other').hidden = !other;
    if (!other) showReasonError('');
  };
  cancelForm.reason.addEventListener('change', () => {
    syncReason();
    if (cancelForm.reason.value === 'other') cancelForm.reasonText.focus();
  });
  cancelForm.reasonText.addEventListener('input', () => cancelForm.reasonText.value.trim() && showReasonError(''));
  cancelForm.addEventListener('submit', (e) => {
    // "Other" needs the guest's own words
    if (e.submitter?.value !== 'next') return;
    e.preventDefault();
    if (cancelForm.reason.value === 'other' && !cancelForm.reasonText.value.trim()) {
      showReasonError(t('error.reasonText'));
      cancelForm.reasonText.focus();
      return;
    }
    // Second step: what exactly gets cancelled, and that it can't be undone
    $('#cancel-summary').innerHTML = summaryRows(KIND === 'transfer' ? [
      [t('row.id'), booking.id],
      [t('transfer.routeLabel'), routeText()],
      [t('transfer.pickup'), whenText()],
      [t('transfer.passengers'), has(booking.guests) ? tp('transfer.pax', booking.guests) : ''],
      [t('transfer.luggage'), has(booking.luggage) ? tp('transfer.bags', booking.luggage) : ''],
      [t('pdf.total'), has(shownTotal()) ? money(shownTotal()) : ''],
    ] : KIND === 'flight' ? [
      [t('row.id'), booking.id],
      [t('cancel.hotel'), hotel.name],
      [t('cancel.dates'), whenText()],
      [t('flight.class'), className(booking.cabin)],
      [t('flight.passengers'), has(booking.guests) ? booking.guests.toLocaleString(locale()) : ''],
      [t('pdf.total'), has(shownTotal()) ? money(shownTotal()) : ''],
    ] : [
      [t('row.id'), booking.id],
      [t('cancel.hotel'), hotelName()],
      [t('cancel.dates'), [whenText(), nights > 0 ? tp(UNIT, nights) : ''].filter(Boolean).join(' · ')],
      [t('pdf.total'), has(shownTotal()) ? money(shownTotal()) : ''],
    ]);
    showCancelStep(2);
  });
  const showCancelStep = (n) => {
    $('#cancel-step-1').hidden = n !== 1;
    $('#cancel-step-2').hidden = n !== 2;
    $(n === 1 ? '#cancel-step-1 [value="keep"]' : '#cancel-back').focus();
  };
  $('#cancel-back').addEventListener('click', () => showCancelStep(1));
  $('#btn-cancel').addEventListener('click', () => {
    cancelForm.reason.value = '';
    cancelForm.reasonText.value = '';
    syncReason();
    $('#cancel-step-1').hidden = false;
    $('#cancel-step-2').hidden = true;
    $('#dlg-cancel').showModal();
  });
  $('#dlg-cancel').addEventListener('close', (e) => {
    if (e.currentTarget.returnValue !== 'cancel') return;
    state = 'cancelled';
    logAct('cancel'); // ❌ Cancel — into the operator's «Лог действий»
    saveCancelled(true); // kept so a reload shows it cancelled
    renderState();
    toast('toast.cancelled');
  });

  $('#applied-pill').addEventListener('click', () => {
    const was = booking.original;
    const pair = (a, b) => (a === b ? esc(b) : `<s>${esc(a)}</s><span aria-hidden="true"> → </span><b>${esc(b)}</b>`);
    const long = (iso) => fmt(iso, { day: 'numeric', month: 'long', year: 'numeric' });
    const whenLong = (b) => [has(b.checkIn) ? long(b.checkIn) : '', has(b.time) ? clock(b.time) : ''].filter(Boolean).join(', ');
    const paxText = (n) => (has(n) ? tp('transfer.pax', n) : '—');
    const bagsText = (n) => (has(n) ? tp('transfer.bags', n) : '—');
    const rows = KIND === 'transfer' ? [
      [t('transfer.pickup'), pair(whenLong(was), whenLong(booking))],
      [t('transfer.passengers'), pair(paxText(was.guests), paxText(booking.guests))],
      [t('transfer.luggage'), pair(bagsText(was.luggage), bagsText(booking.luggage))],
    ] : KIND === 'flight' ? [
      [t('stay.checkIn'), pair(long(was.checkIn), long(booking.checkIn))],
      [t('flight.class'), pair(className(was.cabin) ?? '—', className(booking.cabin) ?? '—')],
      [t('flight.passengers'), pair(String(was.guests ?? '—'), String(booking.guests ?? '—'))],
      ...(depositOnly() ? booking.payment.paid ? [] : [[t('pay.depositLabel'), pair(money(depositFor(was.guests, was.cabin)), money(depositFor(booking.guests, booking.cabin)))]] : has(booking.total) ? [[t('pdf.total'), pair(has(was.total) ? money(was.total) : '—', money(booking.total))]] : []),
    ] : KIND === 'table' ? [
      [t('visit.date'), pair(long(was.checkIn), long(booking.checkIn))],
      [t('visit.time'), pair(clock(was.time), clock(booking.time))],
      [t('visit.guests'), pair(String(was.guests ?? '—'), String(booking.guests ?? '—'))],
    ] : [
      [t('stay.checkIn'), pair(long(was.checkIn), long(booking.checkIn))],
      [t('stay.checkOut'), pair(long(was.checkOut), long(booking.checkOut))],
      [t('pdf.nights'), pair(String(was.nights), String(nights))],
      [t('pdf.total'), pair(money(was.total), money(booking.total))],
    ];
    if (booking.changeNote) rows.push([t('changes.note'), esc(booking.changeNote)]);
    $('#applied-list').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
    $('#dlg-applied').showModal();
  });

  const change = $('#form-change');
  let reinstating = false;
  const openDates = (restore) => {
    reinstating = restore;
    $('#dlg-change-title').textContent = t(restore ? 'reinstate.title' : 'btn.change');
    $('#change-submit').textContent = t(restore ? 'btn.reinstate' : 'change.apply');
    cal.time = booking.time;
    cal.guests = KIND === 'flight' ? booking.guests : booking.guests ?? 2; // a flight's unknown party stays unknown until set
    cal.bags = booking.luggage ?? 0;
    if (KIND === 'flight') {
      cal.cabin = booking.cabin;
      const list = [...(has(booking.cabin) ? [] : ['']), ...classesOnSale()];
      $('#class-select').innerHTML = list.map((c) => `<option value="${esc(c)}">${esc(c ? className(c) : t('flight.pickClass'))}</option>`).join('');
      $('#class-select').value = booking.cabin ?? '';
    }
    openCalendar(booking.checkIn ?? todayIso(), KIND === 'stay' ? booking.checkOut : null);
    change.note.value = restore ? '' : booking.changeNote ?? '';
    $('#change-error').hidden = true;
    $('#dlg-change').showModal();
  };
  $('#btn-share').addEventListener('click', shareTrip);
  $('#btn-reinstate').addEventListener('click', () => openDates(true));
  change.addEventListener('submit', (e) => {
    if (e.submitter?.value !== 'send') return;
    const { checkIn, checkOut } = change;
    const note = change.note.value.trim();
    const next = KIND === 'stay'
      ? { checkIn: checkIn.value, checkOut: checkOut.value }
      : KIND === 'flight'
        ? { checkIn: checkIn.value, cabin: cal.cabin, guests: cal.guests }
      : KIND === 'table'
        ? { checkIn: checkIn.value, time: cal.time, guests: cal.guests }
        : { checkIn: checkIn.value, time: cal.time, guests: cal.guests, luggage: has(booking.luggage) || cal.bags ? cal.bags : booking.luggage }; // unknown luggage stays unknown until set
    const same = Object.entries(next).every(([k, v]) => v === booking[k]);
    let msg = '';
    if (TABLEISH && !checkIn.value) msg = t('error.date');
    else if (TABLEISH && !cal.time) msg = t('error.time');
    else if (KIND === 'stay' && (!checkIn.value || !checkOut.value || checkOut.value <= checkIn.value)) msg = t('error.dates');
    else if (!reinstating && same && note === (booking.changeNote ?? '')) msg = t('error.noChange');
    if (msg) {
      e.preventDefault();
      $('#change-error').textContent = msg;
      $('#change-error').hidden = false;
      return;
    }
    // No backend yet: the change is accepted at once, price follows the nightly rate
    if (reinstating) reinstate(next, note);
    else applyChange(next, note);
  });
  bindCalendar();
  bindVisit();
}

// A cancelled reservation comes back on the dates the guest picks and waits for confirmation again
// New dates (or date, time and guests): the price follows the rate per night or per guest
function setBooking(fields, note) {
  Object.assign(booking, fields, { changeNote: note });
  nights = unitsOf();
  if (KIND === 'flight') booking.total = fareTotal(booking.guests, booking.cabin);
  // A stay is priced per night; a table's deposit is fixed by the restaurant
  if (KIND === 'stay') booking.total = Math.round(nightlyRate * nights * 100) / 100;
}

// The landing date moves with the flight date, so the saved booking never lands before it departs
const landing = () => {
  const { time, days } = trip.out.arr;
  return has(booking.checkIn) && has(time) ? `${addDays(booking.checkIn, days)} ${time}` : null;
};

// The guest's new dates / time / guests, in the import format, written through to server 1 at once
function saveChange(extra) {
  if (!LINK) return;
  const change = KIND === 'stay'
    ? { checkin: booking.checkIn, checkout: booking.checkOut }
    : KIND === 'flight' ? { checkin: booking.time ? `${booking.checkIn} ${booking.time}` : booking.checkIn, checkout: landing(), class: booking.cabin, guests: booking.guests }
    : { checkin: booking.time ? `${booking.checkIn} ${booking.time}` : booking.checkIn, guests: booking.guests };
  postBooking('/booking/change', { change: { ...change, ...extra } }).catch(() => {});
}

// The cancelled/reinstated state, kept so a reload shows the booking as the guest left it
function saveCancelled(v) {
  if (!LINK) return;
  postBooking('/booking/change', { change: { cancelled: v } }).catch(() => {});
}

function reinstate(fields, note) {
  setBooking(fields, note);
  logAct('restore'); // 🔄 Restore — into the operator's «Лог действий»
  saveChange({ cancelled: false }); // the new dates and the un-cancel in one write
  booking.payment.paid = false;
  booking.payment.dueNow = dueFor(booking.total);
  state = 'awaiting';
  renderProperty();
  if ($('.visit__pick[aria-invalid="true"]')) validateVisit(); // values filled in the dialog clear their errors
  renderState();
  toast('toast.reinstated');
}

function applyChange(fields, note) {
  // Keep the reservation as it was before the first change, to show what changed
  const { checkIn, checkOut, time, guests, luggage, total, cabin } = booking;
  booking.original ??= { cabin, checkIn, checkOut, time, guests, luggage, nights, total };
  setBooking(fields, note);
  saveChange();
  if (!booking.payment.paid) booking.payment.dueNow = dueFor(booking.total);
  booking.changed = true;
  logAct('change'); // 🔄 Change — into the operator's «Лог действий»
  renderProperty();
  if ($('.visit__pick[aria-invalid="true"]')) validateVisit(); // values filled in the dialog clear their errors
  renderState();
  toast('toast.changeApplied');
}

/* ==========================================================
   Date range picker: first click = check-in, second = check-out
   ========================================================== */
const cal = { month: null, start: null, end: null, time: null, guests: null, bags: null };
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const todayIso = () => iso(new Date());

function weekStart() {
  try {
    const l = new Intl.Locale(locale());
    return ((l.getWeekInfo?.() ?? l.weekInfo)?.firstDay ?? 1) % 7; // 0 = Sunday
  } catch {
    return 1;
  }
}

const lastCheckOut = (start) => {
  const d = toDate(start);
  return iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() + SETTINGS.maxNights));
};

function openCalendar(start, end) {
  cal.start = start;
  cal.end = end;
  const d = toDate(start);
  cal.month = new Date(d.getFullYear(), d.getMonth(), 1);
  renderCalendar();
}

function renderCalendar() {
  const form = $('#form-change');
  form.checkIn.value = cal.start ?? '';
  form.checkOut.value = cal.end ?? '';

  const n = KIND === 'stay' && cal.start && cal.end ? nightsBetween(cal.start, cal.end) : 0;
  $('#range-price').hidden = KIND !== 'stay';
  $('#range-price').innerHTML = n > 0 ? t('change.price', { nights: tp(UNIT, n), amount: `<strong>${money(Math.round(nightlyRate * n * 100) / 100)}</strong>` }) : '&nbsp;';
  if (KIND === 'flight') {
    // The new total only once the class or party size changes it
    const total = askedFor(cal.guests, cal.cabin);
    $('#range-price').hidden = !has(total) || total === panelTotal() || (depositOnly() && booking.payment.paid);
    $('#range-price').innerHTML = depositOnly() ? `${esc(t('pay.depositLabel'))}: <strong>${money(total)}</strong>` : has(total) ? t('change.price', { amount: `<strong>${money(total)}</strong>` }) : '';
  }
  if (TABLEISH || KIND === 'flight') renderVisitPicker();

  const y = cal.month.getFullYear();
  const m = cal.month.getMonth();
  $('#cal-month').textContent = new Intl.DateTimeFormat(locale(), { month: 'long', year: 'numeric' }).format(cal.month).replace(/\s?г\.$/, '');
  const first = weekStart();
  const now = new Date();
  $('#cal-prev').disabled = y < now.getFullYear() || (y === now.getFullYear() && m <= now.getMonth());
  // Bookings open until SETTINGS.bookUntil; a stay is at most SETTINGS.maxNights long
  const until = SETTINGS.bookUntil;
  $('#cal-next').disabled = `${y}-${pad2(m + 1)}` >= until.slice(0, 7);
  const choosingEnd = KIND === 'stay' && cal.start && !cal.end;
  const notes = [];
  if (choosingEnd) notes.push(t('cal.maxNights', { nights: tp('nights', SETTINGS.maxNights) }));
  if (`${y}-${pad2(m + 1)}` === until.slice(0, 7)) notes.push(t('cal.until', { date: fmt(until, { day: 'numeric', month: 'long', year: 'numeric' }) }));
  $('#cal-note').textContent = notes.join(' ');
  $('#cal-note').hidden = !notes.length;

  const wd = new Intl.DateTimeFormat(locale(), { weekday: 'short' });
  $('#cal-weekdays').innerHTML = Array.from({ length: 7 }, (_, i) => `<span>${wd.format(new Date(2024, 0, 7 + ((first + i) % 7)))}</span>`).join('');

  const lead = (new Date(y, m, 1).getDay() - first + 7) % 7;
  const days = new Date(y, m + 1, 0).getDate();
  const today = todayIso();
  const full = new Intl.DateTimeFormat(locale(), { dateStyle: 'full' });
  let html = '<span></span>'.repeat(lead);
  for (let day = 1; day <= days; day++) {
    const v = iso(new Date(y, m, day));
    const cls = ['cal__day'];
    if (v === cal.start) cls.push('is-start');
    if (v === cal.end || (v === cal.start && !cal.end)) cls.push('is-end');
    if (cal.start && cal.end && v > cal.start && v < cal.end) cls.push('is-in');
    if (v === today) cls.push('is-today');
    const picked = v === cal.start || v === cal.end;
    html += `<button type="button" class="${cls.join(' ')}" data-date="${v}" ${v < today || v > until ? 'disabled' : ''} aria-pressed="${picked}" aria-label="${full.format(toDate(v))}"><span>${day}</span></button>`;
  }
  $('#cal-days').innerHTML = html;
}

// Under the calendar: time, and steppers — a table's party size, or a transfer's passengers and luggage.
function renderVisitPicker() {
  if ($('#time-select')) renderPick($('#time-select'), cal.time);
  stepperRow('guests', cal.guests, MAX_GUESTS, 1, 'guests.max');
  stepperRow('pax', cal.guests, MAX_PAX, 1, `${KIND}.paxMax`);
  stepperRow('bags', cal.bags, MAX_BAGS, 0, 'transfer.bagsMax');
}

// Show one stepper's current value, button states and the "most that can be booked" hint
function stepperRow(id, value, max, min, maxKey) {
  const input = $(`#${id}-count`);
  if (!input) return; // the page has only its own steppers
  if (document.activeElement !== input) input.value = value;
  $(`#${id}-minus`).disabled = value <= min;
  $(`#${id}-plus`).disabled = value >= max;
  const hint = $(`#${id}-hint`);
  hint.textContent = t(maxKey, { count: max });
  hint.hidden = value < max;
}

// Wire one stepper: typing, and the − / + buttons, each clamped to [min, max]
function bindStepper(id, max, min, get, set) {
  const input = $(`#${id}-count`);
  if (!input) return;
  input.addEventListener('input', (e) => {
    const raw = Number.parseInt(e.target.value, 10);
    if (!Number.isFinite(raw)) return;
    set(Math.min(Math.max(min, raw), max));
    if (raw > max) e.target.value = max;
    $('#change-error').hidden = true;
    if (KIND === 'flight') renderCalendar(); // the total follows the party size
    else renderVisitPicker();
  });
  input.addEventListener('change', () => renderVisitPicker());
  const step = (d) => {
    set(Math.min(max, Math.max(min, get() + d)));
    $('#change-error').hidden = true;
    renderCalendar();
  };
  $(`#${id}-minus`).addEventListener('click', () => step(-1));
  $(`#${id}-plus`).addEventListener('click', () => step(1));
}

function bindCalendar() {
  bindStepper('guests', MAX_GUESTS, 1, () => cal.guests, (v) => (cal.guests = v));
  $('#class-select')?.addEventListener('change', (e) => { cal.cabin = e.target.value || null; $('#change-error').hidden = true; renderCalendar(); });
  bindStepper('pax', MAX_PAX, 1, () => cal.guests, (v) => (cal.guests = v));
  bindStepper('bags', MAX_BAGS, 0, () => cal.bags, (v) => (cal.bags = v));
  $('#cal-prev').addEventListener('click', () => {
    cal.month = new Date(cal.month.getFullYear(), cal.month.getMonth() - 1, 1);
    renderCalendar();
  });
  $('#cal-next').addEventListener('click', () => {
    cal.month = new Date(cal.month.getFullYear(), cal.month.getMonth() + 1, 1);
    renderCalendar();
  });
  $('#cal-days').addEventListener('click', (e) => {
    const v = e.target.closest('[data-date]')?.dataset.date;
    if (!v) return;
    // A date past the longest stay starts a new one instead; a transfer/table picks a single day
    if (TABLEISH || KIND === 'flight' || !cal.start || cal.end || v <= cal.start || v > lastCheckOut(cal.start)) {
      cal.start = v;
      cal.end = null;
    } else {
      cal.end = v;
    }
    $('#change-error').hidden = true;
    renderCalendar();
    $(`[data-date="${v}"]`)?.focus();
  });
}

/* ==========================================================
   Preview (reference only): the logo leads back to the workspace hub,
   with the choices this page was opened with
   ========================================================== */
function bindPreview() {
  // Development aid only: never on a real guest link (a deep URL), and off with ?clean (the owner 2026-12-20)
  if (params.has('clean') || LINK) return;
  const q = new URLSearchParams({ page: KIND, check: previewCheck, theme, data: dataset, price: previewPrice, ...(previewDeposit ? { deposit: previewDeposit } : {}) });
  $('.logo').href = `../index.html?${q}`;
}

/* ==========================================================
   Visitor check — before the booking opens.
   Production: "Continue" runs Cloudflare Turnstile (managed mode) and the backend
   verifies its token. A pass opens the page. A fail, an error or no answer in 8 s
   never turns the guest away: they get numbers to type instead. The numbers are
   made and checked by the backend too; here the page does both, for the preview.
   ?check=pass|code|off previews the outcome; ?check=captcha|captcha-error opens
   straight on the numbers, as they first come or after a wrong code.
   ========================================================== */
const previewCheck = pick('check', ['pass', 'code', 'captcha', 'captcha-error', 'off'], 'pass');
const GATE_KEY = 'visitVerified';
// Live when a real link is open and no preview is forced: the production gate (Turnstile + our image) runs
const LIVE = Boolean(LINK) && !params.has('check');
if (LIVE) { try { gatePass = sessionStorage.getItem(PASS_KEY) || null; } catch { gatePass = null; } }
let gateMode = 'start'; // 'start' | 'checking' | 'code'
let gateCode = '';
let gateErrorKey = null;
let challengeMeta = null; // { token, exp } of the current server image, sent back with the guest's answer

function newGateCode() {
  gateCode = Array.from({ length: 5 }, () => '23456789'[Math.floor(Math.random() * 8)]).join('');
  drawGateCode();
}

// Digits a person reads easily: tilted and shifted a little, over light lines and dots
function drawGateCode() {
  const canvas = $('#gate-canvas');
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!w) return;
  const dpr = devicePixelRatio || 1;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  const css = getComputedStyle(document.body);
  const ink = css.getPropertyValue('--c-ink').trim();
  const soft = css.getPropertyValue('--c-ink-2').trim();
  const rnd = (a, b) => a + Math.random() * (b - a);
  ctx.globalAlpha = 0.35;
  ctx.strokeStyle = soft;
  for (let i = 0; i < 4; i++) {
    ctx.lineWidth = rnd(1, 1.8);
    ctx.beginPath();
    ctx.moveTo(0, rnd(0, h));
    ctx.bezierCurveTo(w / 3, rnd(0, h), (2 * w) / 3, rnd(0, h), w, rnd(0, h));
    ctx.stroke();
  }
  ctx.fillStyle = soft;
  for (let i = 0; i < 70; i++) ctx.fillRect(rnd(0, w), rnd(0, h), 1.6, 1.6);
  ctx.globalAlpha = 1;
  ctx.fillStyle = ink;
  ctx.font = `600 34px ${css.fontFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const step = Math.min(44, (w - 24) / gateCode.length);
  const left = (w - step * gateCode.length) / 2 + step / 2;
  [...gateCode].forEach((d, i) => {
    ctx.save();
    ctx.translate(left + i * step + rnd(-3, 3), h / 2 + rnd(-6, 6));
    ctx.rotate(rnd(-0.35, 0.35));
    ctx.fillText(d, 0, 0);
    ctx.restore();
  });
}

function showGateError(key) {
  gateErrorKey = key;
  const error = $('#gate-error');
  error.textContent = key ? t(key) : '';
  error.hidden = !key;
  $('#gate-code').code.setAttribute('aria-invalid', String(Boolean(key)));
  if (key) $('#gate-code').code.setAttribute('aria-describedby', $('#gate-error').id);
  else $('#gate-code').code.removeAttribute('aria-describedby');
}

function renderGate() {
  if ($('#gate').hidden) return;
  $('#gate-text').textContent = t(gateMode === 'code' ? 'gate.codeText' : 'gate.text');
  const btn = $('#gate-continue');
  btn.hidden = gateMode === 'code';
  btn.disabled = gateMode === 'checking';
  btn.innerHTML = gateMode === 'checking' ? `<span class="btn__spinner" aria-hidden="true"></span>${esc(t('gate.checking'))}` : esc(t('gate.continue'));
  $('#gate-code').hidden = gateMode !== 'code';
  if (gateErrorKey) showGateError(gateErrorKey);
}

// Open the page from the booking the backend returns. Assumes a token, a solved image or a pass ticket is set; the
// booking is asked for only now. Throws { unavailable } for an invalid link and { gate } when the check is rejected.
async function enterBooking() {
  const r = await fetchRow();
  initData(r);
  if (cancelledOnLoad) state = 'cancelled'; // the guest cancelled on an earlier visit
  if (pendingLang) {
    await loadLang(pendingLang);
    setLang(pendingLang); // the language the guest chose on an earlier visit
  }
  openPage();
  $('#gate').hidden = true;
  document.body.classList.remove('gated');
  startHeartbeat();
}

// Preview (no backend): the simulated check opens the page
async function passGate() {
  sessionStorage.setItem(GATE_KEY, '1');
  $$('#gate button').forEach((b) => (b.disabled = true));
  try {
    await enterBooking();
  } catch (e) {
    if (e && e.unavailable) return showUnavailable(); // an invalid link: the maintenance page
    return resetGate(); // the check was rejected: let the guest try again
  }
}

// A rejected check: restore the visitor check so the guest can try once more
function resetGate() {
  sessionStorage.removeItem(GATE_KEY);
  $$('#gate button').forEach((b) => (b.disabled = false));
  gateMode = 'start';
  renderGate();
}

// An invalid link (wrong id, revoked, a turned-off domain): the same plain maintenance page, whatever the reason.
// Shown in the browser's language — its locale is loaded here, since the gate ran before any locale was fetched.
async function showUnavailable() {
  await loadLang(lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = RTL.includes(lang.split('-')[0]) ? 'rtl' : 'ltr';
  document.title = t('unavailable.title');
  document.body.className = 'maintenance';
  document.body.removeAttribute('data-theme');
  document.body.innerHTML =
    `<main class="maintenance__box"><h1 class="maintenance__title">${esc(t('unavailable.title'))}</h1>`
    + `<p class="maintenance__text">${esc(t('unavailable.body'))}</p></main>`;
}

function showGateCode() {
  gateMode = 'code';
  renderGate();
  newGateCode();
  $('#gate-code').code.focus();
}

/* ---- Production gate: an invisible Turnstile runs in the background; if it will not pass the visitor silently,
   OUR server digits image is shown (never Cloudflare's own challenge). The backend verifies both. ---- */
let tsWidget = null; // the rendered invisible Turnstile widget
let lastChallenge = ''; // the current image SVG, kept for a redraw on resize
const GATE_TIMEOUT = 8000; // max wait on the invisible check before we show our image instead (the owner 2026-12-21)
let gateStart = 0; // performance.now() when the background check started — to measure how long it took
let capMs = null; // how long the invisible Turnstile took on a pass; sent once, logged by the server
let capErr = null; // the last client-side Turnstile error code; sent once so the server can log why it failed
// The check runs in the BACKGROUND while the guest reads the screen, so pressing «Continue» is instant (the owner
// 2026-12-21). One outcome: a token, or «failed» → our image. The click only acts on the result (or waits for it).
let preToken = ''; // the token from the background run, ready before the click
let preFailed = false; // the background run would not pass this visitor → our image
let clicked = false; // the guest pressed «Continue»
let gateTimer = null;

function onTsToken(token) {
  if (preToken || preFailed) return; // one outcome
  preToken = token;
  capMs = Math.round(performance.now() - gateStart);
  if (clicked) proceedPass(); // the guest is already waiting → open now
}

function onTsFail(code) {
  if (code != null) capErr = String(code).slice(0, 40); // Cloudflare's client-side error code, for logging
  if (preToken || preFailed) return;
  preFailed = true;
  if (clicked) showChallenge(); // already waiting → our image
}

function proceedPass() {
  clearTimeout(gateTimer);
  checkToken = preToken;
  finishGate();
}

// Start the invisible check now, in the background (not on the click)
function runTurnstile() {
  gateStart = performance.now();
  ensureTurnstile().then(() => window.turnstile.execute(tsWidget)).catch(() => onTsFail('script-failed'));
}

function loadTurnstile() {
  if (window.turnstile || $('#ts-api')) return;
  const s = document.createElement('script');
  s.id = 'ts-api';
  s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
  s.async = true;
  s.defer = true;
  document.head.append(s);
}

function ensureTurnstile() {
  if (tsWidget !== null) return Promise.resolve();
  return new Promise((resolve, reject) => {
    let box = $('#ts-box');
    if (!box) {
      box = document.createElement('div');
      box.id = 'ts-box';
      box.hidden = true; // invisible mode: nothing is shown, it runs in the background
      $('.gate__card').append(box);
    }
    const tryRender = (tries) => {
      if (window.turnstile) {
        tsWidget = window.turnstile.render(box, {
          sitekey: SITEKEY,
          callback: onTsToken,
          'error-callback': (code) => { onTsFail(code); return true; }, // suspicious → our image, no Cloudflare retry
          'timeout-callback': () => onTsFail('client-timeout'),
        });
        resolve();
      } else if (tries < 50) {
        setTimeout(() => tryRender(tries + 1), 100);
      } else {
        reject();
      }
    };
    tryRender(0);
  });
}

// Our server digits image, drawn onto the same canvas the preview uses (its background is transparent)
function drawChallenge() {
  const canvas = $('#gate-canvas');
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!w || !lastChallenge) return;
  const dpr = devicePixelRatio || 1;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);
  const img = new Image();
  img.onload = () => {
    const scale = Math.min(w / img.width, h / img.height);
    ctx.drawImage(img, (w - img.width * scale) / 2, (h - img.height * scale) / 2, img.width * scale, img.height * scale);
  };
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(lastChallenge)}`;
}

// Ask the backend for a fresh digits image and show the code step
async function showChallenge() {
  clearTimeout(gateTimer);
  gateMode = 'code';
  renderGate();
  try {
    const res = await fetch('/booking/challenge', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    const data = await res.json();
    capProof = null;
    lastChallenge = data.image || '';
    challengeMeta = { token: data.token, exp: data.exp };
    drawChallenge();
  } catch {
    challengeMeta = null;
  }
  $('#gate-code').code.value = '';
  $('#gate-code').code.focus();
}

// A token or a solved image is set: load the booking, or fall back to a fresh image on a miss
async function finishGate() {
  gateMode = 'checking'; // show the spinner button while the booking loads, so it never looks frozen (the owner 2026-12-21)
  renderGate();
  $$('#gate button').forEach((b) => (b.disabled = true));
  try {
    await enterBooking();
  } catch (e) {
    $$('#gate button').forEach((b) => (b.disabled = false));
    checkToken = '';
    capProof = null;
    if (e && e.unavailable) return showUnavailable();
    await showChallenge(); // rejected → new numbers to try
    showGateError('gate.wrong');
  }
}

async function startGateLive() {
  if (!SITEKEY) return passGate(); // the operator has the captcha off → no gate
  // Try to walk straight in first, showing NOTHING: a pass ticket from this visit, or a server-side clearance for THIS
  // ip+link (the guest already solved this exact link). The gate stays hidden while we ask, so the guest never sees a
  // loading spinner before the press (the owner 2026-12-21). Only if the check is refused do we reveal the gate.
  loadTurnstile(); // fetch the Turnstile script quietly now; the check itself runs only once the gate is shown
  try {
    return await enterBooking();
  } catch (e) {
    if (e && e.unavailable) return showUnavailable();
    if (e && !e.gate) { gatePass = null; try { sessionStorage.removeItem(PASS_KEY); } catch { /* ignore */ } }
    // e.gate (captcha needed) or a transient error → show the Continue button below
  }
  $('#gate').hidden = false;
  gateMode = 'start';
  renderGate();
  runTurnstile(); // the invisible check runs in the background now the gate is up, so the press stays instant
  $('#gate-continue').addEventListener('click', () => {
    if (clicked) return;
    clicked = true;
    if (preToken) return proceedPass(); // the background check already passed → open at once
    if (preFailed) return showChallenge(); // already flagged → our image
    gateMode = 'checking'; // still running: wait for it, but no longer than GATE_TIMEOUT → our image
    renderGate();
    gateTimer = setTimeout(() => { // slow/stuck check → our image; a late token afterwards is ignored
      if (!preToken) { preFailed = true; capErr = capErr || 'gate-timeout'; showChallenge(); }
    }, GATE_TIMEOUT);
  });
  const codeForm = $('#gate-code');
  $('#gate-refresh').addEventListener('click', () => showChallenge());
  codeForm.code.addEventListener('input', () => {
    codeForm.code.value = codeForm.code.value.replace(/\D/g, '').slice(0, 5);
    if (gateErrorKey) showGateError(null);
  });
  codeForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const value = codeForm.code.value;
    if (!value) return showGateError('gate.empty'), codeForm.code.focus();
    if (!challengeMeta) return showGateError('gate.wrong');
    capProof = { answer: value, token: challengeMeta.token, exp: challengeMeta.exp };
    finishGate();
  });
  addEventListener('resize', () => gateMode === 'code' && !$('#gate').hidden && drawChallenge());
}

function startGate() {
  if (LIVE) return startGateLive();
  const preview = previewCheck.startsWith('captcha');
  // A check asked for in the address always runs, also after an earlier pass in this tab
  if (previewCheck === 'off' || (!params.has('check') && sessionStorage.getItem(GATE_KEY))) return passGate();
  $('#gate').hidden = false;
  renderGate();
  $('#gate-continue').addEventListener('click', () => {
    gateMode = 'checking';
    renderGate();
    // Production: turnstile.execute(); pass → passGate(), anything else → showGateCode()
    setTimeout(() => (previewCheck === 'pass' ? passGate() : showGateCode()), 1200);
  });
  const codeForm = $('#gate-code');
  $('#gate-refresh').addEventListener('click', () => {
    newGateCode();
    codeForm.code.value = '';
    showGateError(null);
    codeForm.code.focus();
  });
  codeForm.code.addEventListener('input', () => {
    codeForm.code.value = codeForm.code.value.replace(/\D/g, '').slice(0, 5);
    if (gateErrorKey) showGateError(null);
  });
  codeForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const value = codeForm.code.value;
    if (!value) return showGateError('gate.empty'), codeForm.code.focus();
    if (value !== gateCode) {
      // A miss only brings new numbers: the guest can try as many times as they need
      newGateCode();
      codeForm.code.value = '';
      showGateError('gate.wrong');
      return codeForm.code.focus();
    }
    passGate();
  });
  addEventListener('resize', () => gateMode === 'code' && !$('#gate').hidden && drawGateCode());
  if (preview) {
    showGateCode();
    if (previewCheck === 'captcha-error') showGateError('gate.wrong');
  }
}

// The page itself, once the booking is in
function openPage() {
  render();
  fillForm();
  bindForm();
  bind();
  bindChat();
  bindPayment();
  $('#btn-pdf').addEventListener('click', downloadPdf);
  bindSticky();
  $('#method').addEventListener('change', (e) => {
    payMethod = e.target.value;
    clearPayError();
  });
  $('#gateway').addEventListener('change', (e) => {
    clearPayError();
    gateway = e.target.value;
    gatewayChosen = true;
    renderGateway();
  });
}

/* ==========================================================
   Legal documents. "I don't agree" closes the page.
   ========================================================== */
let legalDoc = null;
function renderLegal() {
  if (!legalDoc) return;
  const texts = LEGAL[lang] ?? LEGAL.en;
  const place = KIND === 'flight' ? 'airline' : KIND === 'transfer' ? 'transfer service' : KIND === 'table' ? 'restaurant' : 'hotel';
  $('#dlg-legal-title').textContent = t(`legal.${legalDoc}`);
  const body = $('#legal-body');
  // Until a translation exists, the English text is marked as English
  body.lang = LEGAL[lang] ? '' : 'en';
  body.innerHTML = texts[legalDoc].map(([h, p]) => `<h3>${esc(h)}</h3><p>${esc(p.replaceAll('{place}', place))}</p>`).join('');
  body.scrollTop = 0;
}

// Browsers let a page close only a tab a script opened; any other tab is emptied instead
function declineTerms() {
  sessionStorage.removeItem(GATE_KEY);
  window.close();
  setTimeout(() => location.replace('about:blank'), 150);
}


function bindLegal() {
  const ro = new ResizeObserver(markLegalLines);
  ro.observe($('.legal-links'));
  $$('.legal-links__btn').forEach((b) => ro.observe(b));
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-legal]');
    if (!btn) return;
    legalDoc = btn.dataset.legal;
    renderLegal();
    $('#dlg-legal').showModal();
  });
  $('#legal-close').addEventListener('click', () => $('#dlg-legal').close());
  $('#dlg-legal').addEventListener('click', (e) => e.target === e.currentTarget && e.currentTarget.close());
  $('#legal-decline').addEventListener('click', declineTerms);
}

// Scramble this page's element ids first (the owner 2026-12-21): a scraper cannot hardcode #price / #booking-id — the
// ids differ every load. $/$$ keep resolving the names the code uses; the look is unchanged. See design-system/ui.js.
scrambleIds();
// Start once the guest's language file is in: the bar and the visitor check, no booking yet
loadLang(lang).then(() => {
  setLang(lang);
  render();
  bindTopbar();
  bindPreview();
  bindLegal();
  startGate();
});
