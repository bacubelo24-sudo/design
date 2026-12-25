/* ==========================================================
   Shared UI behaviour for guest pages. Load after i18n.js (toast uses t())
   and before the page's own script. Only generic helpers live here:
   page logic stays in the page.
   ========================================================== */

/* ---------- DOM ---------- */
/* Dynamic markup (the owner 2026-12-21): a page may scramble its element ids on load so a scraper cannot hardcode
   #price / #booking-id etc. — the ids change every visit. $/$$ map a "#name" in a selector back to the live random id,
   so page code keeps using the stable names it knows. Ids that CSS targets or that are made at runtime stay as they
   are. Empty map (a page that did not scramble) → no rewriting. Classes are untouched, so the look never changes. */
let _idMap = null;
const _mapSel = (sel) => (_idMap && sel.indexOf('#') >= 0
  ? sel.replace(/#([A-Za-z_][\w-]*)/g, (m, id) => '#' + (_idMap[id] || id)) : sel);
// CSS targets these ids directly, so they must not move; runtime-made ids (not present now) are skipped naturally.
const _ID_KEEP = new Set(['cal-weekdays', 'dlg-change']);
function scrambleIds(root = document) {
  _idMap = {};
  const ids = [...root.querySelectorAll('[id]')].map((el) => el.id).filter((id) => !_ID_KEEP.has(id));
  for (const id of ids) _idMap[id] = 'x' + Math.random().toString(36).slice(2, 10);
  for (const el of root.querySelectorAll('[id]')) if (_idMap[el.id]) el.id = _idMap[el.id];
  const REF = ['for', 'form', 'list', 'headers', 'popovertarget', 'aria-labelledby', 'aria-describedby',
    'aria-controls', 'aria-owns', 'aria-activedescendant'];
  for (const el of root.querySelectorAll('*')) {
    for (const a of REF) {
      if (!el.hasAttribute(a)) continue;
      el.setAttribute(a, el.getAttribute(a).split(/\s+/).map((t) => _idMap[t] || t).join(' '));
    }
    const href = el.getAttribute && el.getAttribute('href');
    if (href && href.length > 1 && href[0] === '#' && _idMap[href.slice(1)]) el.setAttribute('href', '#' + _idMap[href.slice(1)]);
  }
}
const $ = (sel, root = document) => root.querySelector(_mapSel(sel));
const $$ = (sel, root = document) => [...root.querySelectorAll(_mapSel(sel))];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// Any value can be missing: null, undefined and '' mean "no data"
const has = (v) => v !== null && v !== undefined && v !== '';

/* ---------- What a guest may type ---------- */
/* Call guardInput(e, maxDigits) from the form's input handler. A key press that can never be right is refused, so the
   field simply takes no more. Pasted and autofilled names and phones are cleaned and cut to fit; a pasted email is
   never rewritten, because dropping a character would turn it into someone else's address: the field shows an error.
   Plain length limits stay in maxlength. */
// The standard allows 64 characters before the @ and 254 in all; both get 20 spare. The total is also in maxlength
const EMAIL_MAX = { local: 64 + 20, total: 254 + 20 };
const emailTooLong = (v) => v.length > EMAIL_MAX.total || v.split('@')[0].length > EMAIL_MAX.local;
const EMAIL_STRAY = /[^A-Za-z0-9._@-]/;
// One @, not first; no edge or double dots; in the domain no underscore and no hyphen next to a dot
function emailShapeOk(v) {
  const [local, domain, ...more] = v.split('@');
  if (more.length || local.length > EMAIL_MAX.local || /^\.|\.\./.test(local)) return false;
  return domain === undefined || (local !== '' && !local.endsWith('.') && !/^[.-]|\.[.-]|-\.|_/.test(domain));
}
// The same letter three times in a row is no name ("III" is); a fourth one is not taken at all
const NAME_RUN = /([\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}])\1{3,}/iu;
const nameLooksOdd = (v) => /([\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}])\1{2}/iu.test(v.replace(/(?<!\p{L})III(?!\p{L})/gu, ''));
const NAME_STRAY = /[^\p{L}\p{M} '’.-]/u;
const countDigits = (v) => v.replace(/\D/g, '').length;
// A number typed with its country code may be longer; the page then asks to drop the code
const digitLimit = (v, max) => (v.trim().startsWith('+') ? max + 3 : max);
const INPUT_RULES = {
  name: {
    clean: (v) => v.replace(/[^\p{L}\p{M} '’.-]/gu, '').replace(/ {2,}/g, ' ').replace(/^[ '’.-]+/, ''),
    fits: (v) => !NAME_RUN.test(v),
    cut: (v) => v.replace(new RegExp(NAME_RUN, 'giu'), (run, ch) => run.slice(0, ch.length * 3)),
  },
  phone: {
    clean: (v) => v.replace(/[^\d +()-]/g, '').replace(/ {2,}/g, ' '),
    fits: (v, max) => countDigits(v) <= digitLimit(v, max),
    cut: (v, max) => { let left = digitLimit(v, max); return v.replace(/\d/g, (d) => (left-- > 0 ? d : '')).trim(); },
  },
  email: { clean: (v) => v.replace(/\s/g, ''), fits: emailShapeOk },
};
// The field as it was before the key press
let typedFrom = null;
document.addEventListener('beforeinput', (e) => {
  const el = e.target;
  typedFrom = el.matches?.('input') ? { el, value: el.value, caret: el.selectionStart } : null;
}, true);
// A full email takes no more key presses, whatever else is wrong with it. True when the key was refused
function holdEmail(e) {
  const el = e.target;
  const was = typedFrom?.el === el ? typedFrom : null;
  const added = was ? el.value.length - was.value.length : 0;
  if (added !== 1 || /Paste|Drop|Replacement/.test(e.inputType) || !emailTooLong(el.value)) return false;
  el.value = was.value;
  el.setSelectionRange(was.caret, was.caret);
  return true;
}
// Returns true when an email or a name got a character that is not allowed
function guardInput(e, maxDigits) {
  const el = e.target;
  const rule = INPUT_RULES[el.hasAttribute('data-name') ? 'name' : el.name === 'phone' ? 'phone' : el.name === 'email' ? 'email' : ''];
  if (rule === INPUT_RULES.email && holdEmail(e)) return EMAIL_STRAY.test(el.value);
  const was = typedFrom?.el === el ? typedFrom : null;
  typedFrom = null;
  if (!rule || e.inputType?.startsWith('delete') || e.inputType?.startsWith('history')) return false;
  const put = (v, caret) => {
    if (v === el.value) return;
    el.value = v;
    el.setSelectionRange(caret, caret);
  };
  const oneKey = was && !/Paste|Drop|Replacement/.test(e.inputType) && el.value.length - was.value.length <= 1;
  const strayInName = rule === INPUT_RULES.name && NAME_STRAY.test(el.value);
  put(rule.clean(el.value), rule.clean(el.value.slice(0, el.selectionStart)).length);
  if (rule === INPUT_RULES.email && EMAIL_STRAY.test(el.value)) {
    const added = !was || el.value.replace(/[A-Za-z0-9._@-]/g, '').length > was.value.replace(/[A-Za-z0-9._@-]/g, '').length;
    if (added && oneKey) put(was.value, was.caret);
    return added;
  }
  if (rule.fits(el.value, maxDigits)) return strayInName;
  if (oneKey && (rule.cut || rule.fits(was.value, maxDigits))) put(was.value, was.caret);
  else if (rule.cut) put(rule.cut(el.value, maxDigits), el.value.length);
  return strayInName;
}

/* ---------- Scrolling ---------- */
/* Smooth page scroll of our own. The browser's behavior:'smooth' turns instant
   when the system has animations off (Windows does this), so the guest would
   jump to the field without seeing where they went. Stops if the guest scrolls. */
let scrollRun = 0;
function scrollPageBy(dy) {
  const from = scrollY;
  const to = Math.max(0, Math.min(from + dy, document.documentElement.scrollHeight - innerHeight));
  const dist = to - from;
  if (Math.abs(dist) < 2) return;
  const run = ++scrollRun;
  const ms = Math.min(700, 300 + Math.abs(dist) * 0.35);
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
  const stop = () => (scrollRun += run === scrollRun ? 1 : 0);
  addEventListener('wheel', stop, { once: true, passive: true });
  addEventListener('touchstart', stop, { once: true, passive: true });
  const t0 = performance.now();
  requestAnimationFrame(function step(now) {
    if (run !== scrollRun) return;
    const k = Math.min(1, (now - t0) / ms);
    scrollTo(0, from + dist * ease(k));
    if (k < 1) requestAnimationFrame(step);
    else removeEventListener('wheel', stop), removeEventListener('touchstart', stop);
  });
}
// Brings an element to the middle of what is visible above the sticky bottom bar
function scrollToEl(el) {
  const r = el.getBoundingClientRect();
  const bar = $('#sticky-cta:not([hidden])')?.getBoundingClientRect().height ?? 0;
  scrollPageBy(r.top + r.height / 2 - (innerHeight - bar) / 2);
}

/* ---------- Toast: <div class="toast" id="toast" role="status"> on the page ---------- */
let toastTimer;
function toast(key) {
  const el = $('#toast');
  el.textContent = t(key);
  el.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2600);
}

/* ---------- Menus: places a fixed .menu popover under (or above) its button ---------- */
function placeMenu(menu, anchor, align = 'right') {
  const r = anchor.getBoundingClientRect();
  // Open upwards when there isn't room below
  if (innerHeight - r.bottom < 280 && r.top > innerHeight - r.bottom) {
    menu.style.top = 'auto';
    menu.style.bottom = `${innerHeight - r.top + 8}px`;
  } else {
    menu.style.top = `${r.bottom + 8}px`;
    menu.style.bottom = 'auto';
  }
  if (align === 'right') {
    menu.style.right = `${Math.max(8, innerWidth - r.right)}px`;
    menu.style.left = 'auto';
  } else {
    menu.style.left = `${Math.max(8, r.left)}px`;
    menu.style.right = 'auto';
  }
}

/* ---------- Legal links footer ---------- */
/* No dot before a link that starts a new line when the footer wraps */
function markLegalLines() {
  let top = null;
  $$('.legal-links__btn').forEach((b) => {
    b.classList.toggle('is-line-start', b.offsetTop !== top);
    top = b.offsetTop;
  });
}
