#!/usr/bin/env node
/* Design linter for the guest site.
   Checks CSS, HTML and JS against the design system rules in CLAUDE.md
   ("UI design" section) and design-system/GUIDE.md.

   Usage:
     node tools/design-lint.js                 lint the whole project
     node tools/design-lint.js a.css b.html    lint these files
     node tools/design-lint.js --hook          PostToolUse hook: reads the tool call
                                               JSON on stdin, lints the edited file,
                                               exit 2 + report on stderr if it breaks a rule

   Exit codes: 0 clean (warnings allowed), 1 errors (CLI), 2 errors (hook).

   Escapes:
     /* design-lint: off *​/ … /* design-lint: on *​/   skip a block (CSS/HTML comment form)
     /* design-lint-allow: <rule> — reason *​/            on the line itself or the line above
     <!-- design-lint-allow: <rule> — reason -->          same, in HTML
   Every escape needs a reason after the rule name. */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DS = path.join(ROOT, 'design-system');
const TOKENS = path.join(DS, 'tokens.css');
const SKIP_DIRS = new Set(['node_modules', '.git', '.claude', 'locales', 'tools', 'plugins']);
const CHECKED = /\.(css|html|js)$/;
// Files that hold raw values by design
const RAW_OK = new Set([TOKENS]);
// Data files and vendor-like files that are not UI code
const SKIP_FILES = /(^|[\\/])(i18n|legal)\.js$|pay-demo\.html$/;

/* Only guest-site UI files are checked. Backend code, bots and scripts are left alone:
   - an .html page that loads the design system (links design-system/…);
   - a .css or .js file that such a page in the same folder loads (href/src="<name>");
   - anything inside design-system/. */
const pageCache = new Map();
function pagesIn(dir) {
  if (!pageCache.has(dir)) {
    const pages = fs.existsSync(dir) ? fs.readdirSync(dir).filter((n) => n.endsWith('.html')).map((n) => fs.readFileSync(path.join(dir, n), 'utf8')).filter((t) => t.includes('design-system/')) : [];
    pageCache.set(dir, pages);
  }
  return pageCache.get(dir);
}
function isUiFile(file) {
  if (file.startsWith(DS + path.sep)) return true;
  const name = path.basename(file);
  if (name.endsWith('.html')) return fs.readFileSync(file, 'utf8').includes('design-system/');
  const attr = name.endsWith('.css') ? 'href' : 'src';
  return pagesIn(path.dirname(file)).some((t) => t.includes(`${attr}="${name}"`));
}

/* ---------- helpers ---------- */
const rel = (f) => path.relative(ROOT, f).split(path.sep).join('/');
const lineOf = (text, index) => text.slice(0, index).split('\n').length;

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') && e.name !== '.') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) walk(p, out); }
    else if (CHECKED.test(e.name) && !SKIP_FILES.test(p) && isUiFile(p)) out.push(p);
  }
  return out;
}

// Blank out ranges between "design-lint: off" and "design-lint: on", keeping line numbers
function fenceOff(text) {
  return text.replace(/design-lint: off[\s\S]*?(design-lint: on|$)/g, (m) => m.replace(/[^\n]/g, ' '));
}
// Remove comments but keep line numbers and positions
function stripCssComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
}
// Remove url(...) and string contents so data URIs don't trip colour checks
function stripUrlsAndStrings(text) {
  return text
    .replace(/url\((["']?)[\s\S]*?\1\)/g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/"[^"\n]*"|'[^'\n]*'/g, (m) => m.replace(/[^\n]/g, ' '));
}
function allowed(lines, n, rule) {
  const re = new RegExp(`design-lint-allow:\\s*${rule}\\b\\s*[—–-]+\\s*\\S`);
  if (re.test(lines[n - 1] || '')) return true;
  // Walk up through the comment lines right above the rule
  for (let i = n - 2; i >= 0 && /^\s*(\/\*|\/\/|<!--|\*)/.test(lines[i]); i--) if (re.test(lines[i])) return true;
  return false;
}

/* ---------- token catalogue ---------- */
function definedProps() {
  const set = new Set();
  const files = fs.existsSync(DS) ? fs.readdirSync(DS).filter((f) => f.endsWith('.css')).map((f) => path.join(DS, f)) : [];
  for (const f of files) for (const m of fs.readFileSync(f, 'utf8').matchAll(/(--[\w-]+)\s*:/g)) set.add(m[1]);
  return set;
}

/* ---------- CSS rules ---------- */
const CSS_RULES = {
  'raw-color': 'Raw colour: use a token from design-system/tokens.css (var(--c-…), var(--shadow-…)).',
  'raw-font': 'font-family outside tokens: use var(--f-ui) or var(--f-display).',
  'font-size': 'Font size must be a type token: var(--t-12 … --t-56).',
  'unknown-var': 'Custom property is not defined in the design system.',
  'important': '!important is reserved for [hidden] and reduced motion in the design system.',
  'z-index': 'z-index must come from the scale: var(--z-raise | --z-sticky | --z-launcher | --z-preview | --z-toast).',
  'radius': 'Border radius must be a token: var(--r-xs | sm | badge | md | control | bubble | card | pill) or 50%.',
  'spacing': 'Spacing off the 4px grid: use var(--s-…) or a multiple of 4.',
  'duration': 'Motion timing: use var(--dur) or a value from the motion table in GUIDE.md.',
};
const SEVERITY = {
  'raw-color': 'error', 'raw-font': 'error', 'unknown-var': 'error', 'important': 'error', 'z-index': 'error',
  'font-size': 'warn', 'radius': 'warn', 'spacing': 'warn', 'duration': 'warn',
};
const MOTION_MS = new Set([180, 240, 260, 280, 320, 700]);

function lintCss(file, text, props) {
  const out = [];
  const lines = text.split('\n');
  const isDs = file.startsWith(DS);
  let body = fenceOff(text);
  const local = new Set([...body.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));
  body = stripUrlsAndStrings(stripCssComments(body));
  const push = (rule, index, extra = '') => {
    const n = lineOf(body, index);
    if (allowed(lines, n, rule)) return;
    out.push({ file, line: n, rule, severity: SEVERITY[rule], msg: CSS_RULES[rule] + (extra ? ` (${extra})` : '') });
  };
  if (!RAW_OK.has(file)) {
    for (const m of body.matchAll(/#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|lab|lch)\(/g)) push('raw-color', m.index, m[0]);
    for (const m of body.matchAll(/font-family\s*:\s*([^;}]+)/g)) if (!/^\s*(var\(--f-[\w-]+\)|inherit)\s*$/.test(m[1])) push('raw-font', m.index);
    for (const m of body.matchAll(/(?<![\w-])font\s*:\s*([^;}]+)/g)) {
      const v = m[1];
      if (/^\s*inherit\s*$/.test(v)) continue;
      if (!/var\(--f-[\w-]+\)\s*$/.test(v)) push('raw-font', m.index, 'shorthand must end with var(--f-…)');
      if (/(^|\s)\d+(\.\d+)?(px|rem|em)\b/.test(v.split('/')[0].replace(/var\([^)]*\)/g, ''))) push('font-size', m.index);
    }
    for (const m of body.matchAll(/font-size\s*:\s*([^;}]+)/g)) if (!/^\s*(var\(--t-\d+\)|inherit|1em|100%)\s*$/.test(m[1])) push('font-size', m.index, m[1].trim());
    for (const m of body.matchAll(/z-index\s*:\s*([^;}]+)/g)) if (!/^\s*var\(--z-[\w-]+\)\s*$/.test(m[1])) push('z-index', m.index, m[1].trim());
    for (const m of body.matchAll(/border(?:-[a-z]+)*-radius\s*:\s*([^;}]+)/g)) {
      const bad = m[1].split(/\s+/).filter((v) => v && !/^(var\(--r-[\w-]+\)|0|50%|inherit)$/.test(v));
      if (bad.length) push('radius', m.index, bad.join(' '));
    }
    for (const m of body.matchAll(/(?<![\w-])(?:margin|padding|gap|row-gap|column-gap)(?:-[a-z]+)*\s*:\s*([^;}]+)/g)) {
      const px = [...m[1].replace(/var\([^)]*\)|calc\([^)]*\)/g, '').matchAll(/(-?\d+(?:\.\d+)?)px/g)].map((x) => +x[1]);
      const bad = px.filter((v) => v % 4 !== 0 && ![1, 2, 6, 10].includes(Math.abs(v)));
      if (bad.length) push('spacing', m.index, bad.map((v) => v + 'px').join(' '));
    }
    for (const m of body.matchAll(/(?:transition|animation)(?:-duration)?\s*:\s*([^;}]+)/g)) {
      const ms = [...m[1].matchAll(/(\d+(?:\.\d+)?)(ms|s)\b/g)].map((x) => (x[2] === 's' ? +x[1] * 1000 : +x[1]));
      const bad = ms.filter((v) => !MOTION_MS.has(v));
      if (bad.length) push('duration', m.index, bad.map((v) => v + 'ms').join(' '));
    }
  }
  const importantOk = isDs && /base\.css$|components\.css$/.test(file);
  for (const m of body.matchAll(/!important/g)) {
    if (importantOk) {
      const before = body.slice(0, m.index);
      const inReduced = before.lastIndexOf('prefers-reduced-motion') > before.lastIndexOf('\n}');
      const inHidden = /\[hidden\][^{]*\{[^}]*$/.test(before);
      const inPdf = /\.pdf[^{]*\{[^}]*$/.test(before);
      if (inReduced || inHidden || inPdf) continue;
    }
    if (/\.pdf[^{]*\{[^}]*$/.test(body.slice(0, m.index))) continue;
    push('important', m.index);
  }
  for (const m of body.matchAll(/var\(\s*(--[\w-]+)/g)) if (!props.has(m[1]) && !local.has(m[1])) push('unknown-var', m.index, m[1]);
  return out;
}

/* ---------- HTML rules ---------- */
const HTML_RULES = {
  'inline-style': 'Inline style attribute: use a class from the design system.',
  'style-tag': '<style> in a page: put page styles in its stylesheet, shared ones in design-system/components.css.',
  'button-type': '<button> needs type="button" or type="submit".',
  'img-alt': '<img> needs alt ("" if decorative).',
  'icon-name': 'Icon-only control needs a name: aria-label or data-i18n-aria.',
  'blank-rel': 'target="_blank" needs rel="noopener".',
  'ds-order': 'Page must load design-system tokens.css, base.css, components.css in this order, before its own CSS.',
  'i18n': 'Visible text without data-i18n: every string goes through i18n (EN + 40 locales).',
  'theme': '<body> needs data-theme (gray | direct | reserve) or the page has no palette.',
};
const HTML_SEVERITY = { 'i18n': 'warn' };

function lintHtml(file, text) {
  const out = [];
  const lines = text.split('\n');
  const body = text.replace(/<!--[\s\S]*?-->/g, (m) => (/design-lint/.test(m) ? m : m.replace(/[^\n]/g, ' ')));
  const fenced = fenceOff(body);
  const push = (rule, index, extra = '') => {
    const n = lineOf(fenced, index);
    if (allowed(lines, n, rule)) return;
    out.push({ file, line: n, rule, severity: HTML_SEVERITY[rule] || 'error', msg: HTML_RULES[rule] + (extra ? ` (${extra})` : '') });
  };
  const isPage = /<html[\s>]/i.test(fenced);
  if (isPage) {
    const links = [...fenced.matchAll(/<link[^>]+rel=["']stylesheet["'][^>]*>/gi)].map((m) => ({ i: m.index, href: (m[0].match(/href=["']([^"']+)/) || [])[1] || '' }));
    const abs = (h) => (/^https?:/.test(h) ? h : path.resolve(path.dirname(file), h));
    const ds = ['tokens.css', 'base.css', 'components.css'].map((n) => links.findIndex((l) => abs(l.href) === path.join(DS, n)));
    const own = links.findIndex((l) => !/^https?:/.test(l.href) && !['tokens.css', 'base.css', 'components.css'].some((n) => abs(l.href) === path.join(DS, n)));
    if (ds.some((x) => x < 0) || !(ds[0] < ds[1] && ds[1] < ds[2]) || (own >= 0 && own < ds[2])) push('ds-order', links[0]?.i ?? 0);
    const bodyTag = fenced.match(/<body[^>]*>/i);
    if (bodyTag && !/data-theme=/.test(bodyTag[0]) && !/data-theme-from-js/.test(bodyTag[0])) push('theme', bodyTag.index);
  }
  for (const m of fenced.matchAll(/<[a-z][\w-]*\b[^>]*\sstyle\s*=\s*["'][^"']*["'][^>]*>/gi)) push('inline-style', m.index);
  for (const m of fenced.matchAll(/<style[\s>]/gi)) push('style-tag', m.index);
  for (const m of fenced.matchAll(/<button\b[^>]*>/gi)) if (!/\stype\s*=/.test(m[0])) push('button-type', m.index);
  for (const m of fenced.matchAll(/<img\b[^>]*>/gi)) if (!/\salt\s*=/.test(m[0])) push('img-alt', m.index);
  for (const m of fenced.matchAll(/<a\b[^>]*target=["']_blank["'][^>]*>/gi)) if (!/rel=["'][^"']*noopener/.test(m[0])) push('blank-rel', m.index);
  // Icon-only buttons/links: content is only an <svg> (or empty)
  for (const m of fenced.matchAll(/<(button|a)\b([^>]*)>([\s\S]*?)<\/\1>/gi)) {
    const [, , attrs, inner] = m;
    if (!/<svg/i.test(inner)) continue; // empty: filled from JS with translated text
    const rest = inner.replace(/<svg[\s\S]*?<\/svg>/gi, '');
    if (/<[a-z]/i.test(rest)) continue; // has a text holder filled from JS
    const text = rest.replace(/<[^>]+>/g, '').trim();
    if (!text && !/aria-label|data-i18n|aria-labelledby/.test(attrs) && !/data-i18n/.test(inner)) push('icon-name', m.index);
  }
  // Visible text: a text node with letters in an element that has no data-i18n (heuristic)
  // Developer pages (catalogue, hub) opt out with <html data-lint-no-i18n>
  const textRe = />([^<>]*[A-Za-zÀ-ÿА-Яа-я][^<>]*)</g;
  if (!/<html[^>]*data-lint-no-i18n/i.test(fenced)) for (const m of fenced.matchAll(textRe)) {
    const txt = m[1].trim();
    if (!txt || /^[{}&;#\w-]+;$/.test(txt)) continue;
    const before = fenced.slice(0, m.index + 1);
    const openTag = before.slice(before.lastIndexOf('<'));
    if (/^<(script|style|title|option|code|pre|kbd)\b/i.test(openTag)) continue;
    if (/^<\//.test(openTag) || /data-i18n|data-bind|data-i18n-skip/.test(openTag)) continue;
    if (/<script\b[^>]*>[^]*$/i.test(before) && !/<\/script>[^]*$/i.test(before.slice(before.lastIndexOf('<script')))) continue;
    if (/class=["'][^"']*preview/.test(before.slice(Math.max(0, before.lastIndexOf('<form')), before.length)) && before.lastIndexOf('</form>') < before.lastIndexOf('class="preview')) continue;
    push('i18n', m.index, txt.slice(0, 40));
  }
  return out;
}

/* ---------- JS rules ---------- */
const JS_RULES = {
  'inline-style-js': 'Setting element.style.<prop> in JS: toggle a class or a data attribute instead.',
  'raw-color-js': 'Raw colour in JS: read it from CSS (getComputedStyle) or use a token.',
};
function lintJs(file, text) {
  const out = [];
  const lines = text.split('\n');
  const body = fenceOff(text).replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/(^|[^:])\/\/.*$/gm, (m, p) => p + ' '.repeat(m.length - p.length));
  const push = (rule, index, extra = '') => {
    const n = lineOf(body, index);
    if (allowed(lines, n, rule)) return;
    out.push({ file, line: n, rule, severity: 'warn', msg: JS_RULES[rule] + (extra ? ` (${extra})` : '') });
  };
  for (const m of body.matchAll(/\.style\.(?!setProperty\(\s*['"]--|(?:top|left|right|bottom|width|height|transform|inset)\b)[a-zA-Z]+\s*=(?!=)/g)) push('inline-style-js', m.index, m[0]);
  for (const m of body.matchAll(/['"`]#[0-9a-fA-F]{3,8}['"`]/g)) push('raw-color-js', m.index, m[0]);
  return out;
}

/* ---------- run ---------- */
function lintFile(file, props) {
  const text = fs.readFileSync(file, 'utf8');
  if (file.endsWith('.css')) return lintCss(file, text, props);
  if (file.endsWith('.html')) return lintHtml(file, text);
  if (file.endsWith('.js')) return lintJs(file, text);
  return [];
}

function report(issues, stream) {
  for (const i of issues) stream.write(`${rel(i.file)}:${i.line}  ${i.severity === 'error' ? 'error' : 'warn '}  ${i.rule}  ${i.msg}\n`);
}

function main() {
  const args = process.argv.slice(2);
  const props = definedProps();
  if (args[0] === '--hook') {
    let raw = '';
    process.stdin.on('data', (d) => (raw += d));
    process.stdin.on('end', () => {
      let file;
      try { const j = JSON.parse(raw); file = j.tool_input?.file_path || j.tool_input?.path; } catch { return process.exit(0); }
      if (!file || !CHECKED.test(file)) return process.exit(0);
      file = path.resolve(file);
      if (!file.startsWith(ROOT) || SKIP_FILES.test(file) || [...SKIP_DIRS].some((d) => file.includes(path.sep + d + path.sep)) || !fs.existsSync(file) || !isUiFile(file)) return process.exit(0);
      const issues = lintFile(file, props);
      const errors = issues.filter((i) => i.severity === 'error');
      if (!issues.length) return process.exit(0);
      process.stderr.write(`design-lint: ${rel(file)} — ${errors.length} error(s), ${issues.length - errors.length} warning(s). Rules: CLAUDE.md → "UI design".\n`);
      report(issues, process.stderr);
      process.exit(errors.length ? 2 : 0);
    });
    return;
  }
  const files = args.length ? args.map((a) => path.resolve(a)) : walk(ROOT);
  const issues = files.flatMap((f) => lintFile(f, props));
  report(issues, process.stdout);
  const errors = issues.filter((i) => i.severity === 'error').length;
  console.log(`\ndesign-lint: ${files.length} files, ${errors} error(s), ${issues.length - errors} warning(s)`);
  process.exit(errors ? 1 : 0);
}

if (require.main === module) main();
module.exports = { lintCss, lintHtml, lintJs, definedProps };
