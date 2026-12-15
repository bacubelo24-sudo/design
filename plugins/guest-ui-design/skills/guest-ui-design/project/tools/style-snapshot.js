/* Style snapshot: catches visual regressions after a refactor of shared CSS.
   Records the computed style of every element on a page (layout, colour, type,
   spacing, motion) in localStorage, then compares a later run against it.

   Run in the page (browser devtools or the agent's javascript tool), served
   from the project root (http://localhost:5173/…):

     await new Promise((r) => { const s = document.createElement('script');
       s.src = '/tools/style-snapshot.js'; s.onload = r; document.head.append(s); });
     await styleSnapshot('stay-1280', 'base');   // before the change
     await styleSnapshot('stay-1280');           // after: { total, diffs[] }

   Take each base at a fixed viewport (1280, 773, 375) and state (errors shown,
   dialog open…), then repeat the same steps after the change. total: 0 = identical.

   A new page against the reference (different pages, same shared parts):
     on the reference  await styleParts('parts-1280', 'base');
     on the new page   await styleParts('parts-1280');   // { total, diffs, missing } */
(function () {
  const PROPS = ['display', 'position', 'width', 'height', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
    'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'color', 'background-color', 'background-image',
    'border-top-width', 'border-top-color', 'border-bottom-width', 'border-bottom-color', 'border-left-width',
    'border-top-left-radius', 'font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing', 'text-align',
    'text-decoration-line', 'text-decoration-color', 'text-decoration-thickness', 'text-underline-offset', 'gap',
    'grid-template-columns', 'justify-content', 'align-items', 'box-shadow', 'opacity', 'transform', 'transition',
    'animation-name', 'overflow', 'z-index', 'white-space', 'outline-style', 'cursor', 'inset'];

  function pathOf(el) {
    const parts = [];
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
      parts.unshift(e.tagName + (e.id ? '#' + e.id : ':' + [...e.parentElement.children].indexOf(e)));
    }
    return parts.join('>');
  }

  function capture() {
    const out = {};
    const els = [...document.querySelectorAll('body *')].filter((e) => !e.closest('.preview, svg, script, #pdf-doc'));
    for (const el of els) {
      for (const pseudo of ['', '::before', '::after']) {
        const cs = getComputedStyle(el, pseudo || null);
        if (pseudo && cs.content === 'none') continue;
        out[pathOf(el) + pseudo] = PROPS.map((p) => {
          const v = cs.getPropertyValue(p);
          return /^-?\d+(\.\d+)?px$/.test(v) ? Math.round(parseFloat(v)) + 'px' : v;
        }).join('|') + (pseudo ? '|' + cs.content : '');
      }
    }
    return out;
  }

  window.styleSnapshot = async function (name, mode, settleMs = 1200) {
    await new Promise((r) => setTimeout(r, settleMs));
    const now = capture();
    const key = 'style-snapshot:' + name;
    if (mode === 'base') {
      localStorage.setItem(key, JSON.stringify(now));
      return { name, elements: Object.keys(now).length, saved: true };
    }
    const base = JSON.parse(localStorage.getItem(key) || 'null');
    if (!base) return { name, error: 'no base: run with mode "base" first' };
    const labels = PROPS.concat('content');
    const diffs = [];
    for (const k of new Set([...Object.keys(base), ...Object.keys(now)])) {
      if (base[k] === now[k]) continue;
      if (!base[k] || !now[k]) { diffs.push(k + (base[k] ? ' — gone' : ' — new')); continue; }
      const a = base[k].split('|');
      const b = now[k].split('|');
      diffs.push(k.slice(-90) + ' :: ' + a.map((v, i) => (v !== b[i] ? `${labels[i]}: ${v} → ${b[i]}` : null)).filter(Boolean).join('; '));
    }
    return { name, elements: Object.keys(now).length, total: diffs.length, diffs: diffs.slice(0, 50) };
  };

  /* Shared parts across DIFFERENT pages: the look of the top bar, buttons, fields, cards,
     visitor check and chat, without their size or place (those follow each page's content).
     On the reference: await styleParts('parts-1280', 'base'); on the new page, same width:
     await styleParts('parts-1280') → { total, diffs, missing } (missing: part not on one page). */
  const PARTS = ['.topbar', '.topbar__inner', '.logo', '.tool:not(.tool--currency)', '.launcher', '.card', '.card__title',
    '.btn--primary', '.btn--secondary', '.btn-text', '.input:not(.phone .input, .gate__input, .stepper__value, select, textarea)', 'label.field__label, .field > .field__label:not(legend)', '.field-error', '.form-hint',
    '.segmented', '.phone__code', '.pill', '.gate__card', '.gate__title', '.gate__text', '.legal-links__btn',
    '.support', '.toast', '.dialog'];
  const LOOK = ['color', 'background-color', 'background-image', 'border-top-width', 'border-top-color',
    'border-bottom-color', 'border-top-left-radius', 'font-family', 'font-size', 'font-weight', 'line-height',
    'letter-spacing', 'text-decoration-line', 'padding-top', 'padding-left', 'box-shadow', 'transition'];
  // Containers: only their skin; what is inside them sets their padding and size
  const SKIN = new Set(['color', 'background-color', 'background-image', 'border-top-color', 'border-bottom-color', 'border-top-left-radius', 'box-shadow']);
  const SKIN_ONLY = new Set(['.card', '.support', '.dialog']);
  function captureParts() {
    const out = {};
    for (const sel of PARTS) {
      const all = [...document.querySelectorAll(sel)].filter((e) => !e.closest('.preview, #pdf-doc'));
      const el = all.find((e) => e.offsetParent) ?? all[0];
      if (!el) continue;
      const cs = getComputedStyle(el);
      out[sel] = LOOK.map((p) => (SKIN_ONLY.has(sel) && !SKIN.has(p) ? '' : cs.getPropertyValue(p))).join('|');
    }
    return out;
  }
  window.styleParts = async function (name, mode, settleMs = 1200) {
    await new Promise((r) => setTimeout(r, settleMs));
    const now = captureParts();
    const key = 'style-parts:' + name;
    if (mode === 'base') {
      localStorage.setItem(key, JSON.stringify(now));
      return { name, parts: Object.keys(now), saved: true };
    }
    const base = JSON.parse(localStorage.getItem(key) || 'null');
    if (!base) return { name, error: 'no base: run with mode "base" first' };
    const diffs = [];
    const missing = [];
    for (const sel of PARTS) {
      if (!base[sel] || !now[sel]) { if (base[sel] || now[sel]) missing.push(sel); continue; }
      if (base[sel] === now[sel]) continue;
      const a = base[sel].split('|');
      const b = now[sel].split('|');
      diffs.push(sel + ' :: ' + a.map((v, i) => (v !== b[i] ? `${LOOK[i]}: ${v} → ${b[i]}` : null)).filter(Boolean).join('; '));
    }
    return { name, total: diffs.length, diffs, missing };
  };
})();
