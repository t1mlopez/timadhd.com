#!/usr/bin/env node
/**
 * Append a changelog entry to CHANGELOG.md (newest at the end).
 * Usage:
 *   node tools/add-changelog-entry.js "Title of change" "Bullet 1" "Bullet 2" ...
 * Examples:
 *   node tools/add-changelog-entry.js "Fix overflow" "Only Chat scrolls" "Recent Gifts is capped"
 *
 * If CHANGELOG.md does not exist, it will be created with a header.
 */
const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '..', 'CHANGELOG.md');

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error('Usage: node tools/add-changelog-entry.js "Title" "Bullet 1" "Bullet 2" ...');
  process.exit(1);
}
const title = args[0];
const bullets = args.slice(1);

function ensureHeader(md){
  if (!/^#\s*Changelog/m.test(md)) {
    return '# Changelog\n\n_Chronological (oldest \u2192 newest). New entries are appended at the end._\n\n' + md;
  }
  return md;
}

function makeEntry(title, bullets){
  const now = new Date();
  const stamp = now.toISOString().replace('T',' ').replace(/\.\d+Z$/,' UTC');
  let out = `## ${stamp} — ${title}\n`;
  if (bullets.length === 0) bullets.push('No details provided.');
  for (const b of bullets) {
    out += (b.startsWith('-') ? b : '- ' + b) + '\n';
  }
  out += '\n';
  return out;
}

let md = '';
try { md = fs.readFileSync(file, 'utf8'); } catch {} // ignore
md = ensureHeader(md || '');

// Remove "append here" marker if present, we always append to end
const marker = /---\n_Append new changes below this line.*?\n\n?/s;
md = md.replace(marker, '');

const entry = makeEntry(title, bullets);
fs.writeFileSync(file, md + entry, 'utf8');
console.log('Appended changelog entry:', title);
