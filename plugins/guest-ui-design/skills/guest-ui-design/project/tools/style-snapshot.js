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
   dialog open…), then repeat the same steps after the change. total: 0 = identical. */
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
})();
