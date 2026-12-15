#!/usr/bin/env node
/* Pre-push check for the guest site. Runs everything that can run without a browser:
     1. design-lint        design rules (CSS, HTML, JS)
     2. JS syntax          node --check on every script
     3. locales            41 languages against English
     4. local references   every src/href to a local file exists
     5. plugin copy        the skill repo copy (../design-skill) matches the project
   Usage: node tools/check.js        exit 0 = ready to push
   Called by .githooks/pre-push. Browser checks (snapshot, screenshots) are in GUIDE.md §12. */
'use strict';
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SKIP = new Set(['node_modules', '.git', '.claude', 'project']); // project/ = packed copy, checked by "plugin copy"
const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const p = path.join(d, e.name);
    e.isDirectory() ? walk(p) : files.push(p);
  }
})(ROOT);

const results = [];
function step(name, fn) {
  const t0 = Date.now();
  let ok = false;
  let out = '';
  try { [ok, out] = fn(); } catch (e) { out = e.stack || String(e); }
  results.push({ name, ok, ms: Date.now() - t0 });
  console.log(`${ok ? '✓' : '✗'} ${name}`);
  if (!ok && out.trim()) console.log(out.trim().split('\n').map((l) => '    ' + l).join('\n'));
}
const node = (args) => spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8' });

step('design-lint', () => {
  const r = node([path.join(__dirname, 'design-lint.js')]);
  return [r.status === 0, r.stdout + r.stderr];
});

step('JS syntax', () => {
  const bad = files.filter((f) => f.endsWith('.js')).map((f) => [f, node(['--check', f])]).filter(([, r]) => r.status !== 0);
  return [!bad.length, bad.map(([f, r]) => path.relative(ROOT, f) + '\n' + r.stderr).join('\n')];
});

step('locales', () => {
  const r = node([path.join(__dirname, 'check-locales.js')]);
  return [r.status === 0, r.stdout + r.stderr];
});

step('local references', () => {
  const missing = [];
  for (const f of files.filter((x) => x.endsWith('.html'))) {
    const html = fs.readFileSync(f, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
    for (const m of html.matchAll(/\s(?:src|href)=["']([^"'#?]+)/g)) {
      const ref = m[1];
      if (/^(https?:|mailto:|tel:|data:|javascript:|\/\/)/.test(ref) || ref.includes('${')) continue;
      const target = path.resolve(path.dirname(f), ref);
      if (!fs.existsSync(target)) missing.push(`${path.relative(ROOT, f)} → ${ref}`);
    }
  }
  return [!missing.length, missing.join('\n')];
});

if (fs.existsSync(path.join(__dirname, 'build-plugin.js'))) {
  step('plugin copy', () => {
    const r = node([path.join(__dirname, 'build-plugin.js'), '--check']);
    return [r.status === 0, r.stdout + r.stderr];
  });
}

const failed = results.filter((r) => !r.ok);
console.log(failed.length ? `\ncheck: ${failed.length} step(s) failed — fix before pushing.` : '\ncheck: all passed.');
process.exit(failed.length ? 1 : 0);
