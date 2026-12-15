/* ==========================================================
   Shared UI behaviour for guest pages. Load after i18n.js (toast uses t())
   and before the page's own script. Only generic helpers live here:
   page logic stays in the page.
   ========================================================== */

/* ---------- DOM ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// Any value can be missing: null, undefined and '' mean "no data"
const has = (v) => v !== null && v !== undefined && v !== '';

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
