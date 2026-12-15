#!/usr/bin/env node
/* Installs the guest-site design system into a project.

   Usage:
     node install.js [target]           install into target (default: current folder)
     node install.js [target] --check   only report what is missing or differs
     node install.js [target] --force   overwrite files that differ from the kit

   What it does:
   - copies project/ (design system, reference pages, tools, rules, agent) into target;
   - a file that already exists and is identical is skipped;
   - a file that differs is NOT overwritten (listed as a conflict) unless --force;
   - .claude/settings.json is merged: hooks, plugins and skill switches are added,
     nothing of the project's own is removed;
   - CLAUDE.md: if the project has its own, the kit rules are appended once;
   - .gitignore: missing lines are appended;
   - if target is a git repo, sets core.hooksPath to .githooks (pre-push check).
   Exit code: 0 ok, 1 conflicts left (or --check found differences). */
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const KIT = path.join(__dirname, 'project');
const args = process.argv.slice(2);
const CHECK = args.includes('--check');
const FORCE = args.includes('--force');
const TARGET = path.resolve(args.find((a) => !a.startsWith('--')) || process.cwd());
const MARK = '<!-- guest-ui-design -->';

function list(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? list(p, base) : [path.relative(base, p)];
  });
}

// Objects merge key by key, arrays gain the items they lack, the project's scalars win —
// except plugin and skill switches: the kit's choice of what is on or off always wins
const KIT_WINS = new Set(['enabledPlugins', 'skillOverrides']);
function merge(into, from, kitWins = false) {
  for (const [k, v] of Object.entries(from)) {
    if (Array.isArray(v)) {
      into[k] = Array.isArray(into[k]) ? into[k] : [];
      for (const item of v) if (!into[k].some((x) => JSON.stringify(x) === JSON.stringify(item))) into[k].push(item);
    } else if (v && typeof v === 'object') {
      into[k] = into[k] && typeof into[k] === 'object' && !Array.isArray(into[k]) ? into[k] : {};
      merge(into[k], v, kitWins || KIT_WINS.has(k));
    } else if (kitWins || !(k in into)) {
      into[k] = v;
    }
  }
  return into;
}

const done = { copied: [], same: [], merged: [], conflicts: [] };

for (const rel of list(KIT)) {
  const src = path.join(KIT, rel);
  const dst = path.join(TARGET, rel);
  const kit = fs.readFileSync(src);
  const norm = rel.split(path.sep).join('/');

  if (!fs.existsSync(dst)) {
    done.copied.push(norm);
    if (!CHECK) { fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.writeFileSync(dst, kit); }
    continue;
  }
  const cur = fs.readFileSync(dst);
  if (cur.equals(kit)) { done.same.push(norm); continue; }

  if (norm === '.claude/settings.json') {
    const next = JSON.stringify(merge(JSON.parse(cur.toString('utf8')), JSON.parse(kit.toString('utf8'))), null, 2) + '\n';
    if (next !== cur.toString('utf8')) { done.merged.push(norm); if (!CHECK) fs.writeFileSync(dst, next); } else done.same.push(norm);
  } else if (norm === 'CLAUDE.md' && !FORCE) {
    const text = cur.toString('utf8');
    if (text.includes(MARK) || text.includes('## UI design')) done.same.push(norm + ' (rules already present)');
    else { done.merged.push(norm); if (!CHECK) fs.writeFileSync(dst, text.trimEnd() + '\n\n' + MARK + '\n' + kit.toString('utf8')); }
  } else if (norm === '.gitignore') {
    const have = new Set(cur.toString('utf8').split(/\r?\n/));
    const add = kit.toString('utf8').split(/\r?\n/).filter((l) => l && !have.has(l));
    if (add.length) { done.merged.push(norm); if (!CHECK) fs.appendFileSync(dst, '\n' + add.join('\n') + '\n'); } else done.same.push(norm);
  } else if (FORCE) {
    done.copied.push(norm + ' (overwritten)');
    if (!CHECK) fs.writeFileSync(dst, kit);
  } else {
    done.conflicts.push(norm);
  }
}

if (!CHECK && fs.existsSync(path.join(TARGET, '.git'))) {
  spawnSync('git', ['config', 'core.hooksPath', '.githooks'], { cwd: TARGET });
  try { fs.chmodSync(path.join(TARGET, '.githooks', 'pre-push'), 0o755); } catch { /* Windows */ }
}

const show = (title, arr, max = 12) => arr.length && console.log(`${title} (${arr.length}):\n  ` + arr.slice(0, max).join('\n  ') + (arr.length > max ? `\n  … +${arr.length - max}` : ''));
console.log(`${CHECK ? 'check' : 'install'}: ${TARGET}`);
show(CHECK ? 'missing' : 'copied', done.copied);
show(CHECK ? 'would merge' : 'merged', done.merged);
console.log(`identical: ${done.same.length}`);
show('CONFLICTS — differ from the kit, left as they are (compare, then rerun with --force if the kit should win)', done.conflicts, 50);
process.exit(done.conflicts.length || (CHECK && (done.copied.length || done.merged.length)) ? 1 : 0);
