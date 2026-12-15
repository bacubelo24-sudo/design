#!/usr/bin/env node
/* Checks every locale file against English (inline in <section>/i18n.js):
   same keys, same {placeholders}, plural objects carry every CLDR category
   the locale uses, nothing empty. A section is any top-level folder that has
   both i18n.js and locales/ (reference/, and every new section built from it).
   Usage: node tools/check-locales.js [de fr …]   (no args = every locale file) */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const SECTIONS = fs.readdirSync(ROOT, { withFileTypes: true })
  .filter((e) => e.isDirectory() && fs.existsSync(path.join(ROOT, e.name, 'i18n.js')) && fs.existsSync(path.join(ROOT, e.name, 'locales')))
  .map((e) => path.join(ROOT, e.name));

function english(DIR) {
  const ctx = {
    URLSearchParams, Intl, location: { search: '' }, navigator: { language: 'en' },
    localStorage: { getItem: () => null, setItem() {} },
    document: { documentElement: {}, querySelectorAll: () => [], body: { dataset: {} } },
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(DIR, 'i18n.js'), 'utf8') + '\nthis.__M = MESSAGES;', ctx);
  return ctx.__M.en;
}

function checkSection(DIR) {
  const LOCALES = path.join(DIR, 'locales');
  const en = english(DIR);
  const codes = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(LOCALES).filter((f) => f.endsWith('.js')).map((f) => f.replace(/\.js$/, ''));
  const vars = (s) => (s.match(/\{\w+\}/g) || []).sort().join(',');
  let bad = 0;
  for (const code of codes) {
    const errs = [];
    const ctx = { MESSAGES: {} };
    vm.createContext(ctx);
    try { vm.runInContext(fs.readFileSync(path.join(LOCALES, code + '.js'), 'utf8'), ctx); } catch (e) { errs.push('parse: ' + e.message); }
    const m = ctx.MESSAGES[code];
    if (!m) errs.push(`MESSAGES['${code}'] not set`);
    else {
      let cats = [];
      try { cats = new Intl.PluralRules(m.locale).resolvedOptions().pluralCategories; } catch { errs.push('bad locale ' + m.locale); }
      for (const [k, v] of Object.entries(en)) {
        if (k === 'locale') continue;
        if (!(k in m)) { errs.push('missing ' + k); continue; }
        if (typeof v === 'string') {
          if (typeof m[k] !== 'string') errs.push(k + ' should be a string');
          else if (vars(v) !== vars(m[k])) errs.push(`${k} placeholders ${vars(m[k])} ≠ ${vars(v)}`);
          else if (!m[k].trim()) errs.push(k + ' empty');
        } else {
          if (typeof m[k] !== 'object') { errs.push(k + ' should be a plural object'); continue; }
          for (const c of cats) if (!(c in m[k])) errs.push(`${k} lacks plural "${c}"`);
          for (const [c, s] of Object.entries(m[k])) if (vars(s) !== vars(v.other)) errs.push(`${k}.${c} placeholders`);
        }
      }
      for (const k of Object.keys(m)) if (!(k in en)) errs.push('extra key ' + k);
    }
    if (errs.length) { bad++; console.log(`✗ ${path.basename(DIR)}/${code}\n  ` + errs.join('\n  ')); }
  }
  console.log(`check-locales: ${path.basename(DIR)} — ${Object.keys(en).length} keys, ${codes.length} locales, ${bad} with problems`);
  return bad;
}

function main() {
  let bad = 0;
  for (const dir of SECTIONS) bad += checkSection(dir);
  if (!SECTIONS.length) console.log('check-locales: no section with i18n.js + locales/');
  process.exit(bad ? 1 : 0);
}

main();
