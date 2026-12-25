// Run with: node tests/projects.mjs   Checks what you wrote in projects.js. No packages required.
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const window = {};
vm.runInNewContext(readFileSync(new URL('projects.js', root), 'utf8'), { window }, { filename: 'projects.js' });

const problems = [];
const titles = new Set();
const enabled = window.PROJECTS.filter(p => p.enabled);
for (const p of enabled) {
  const name = p.title || '(no title)';
  for (const field of ['title', 'summary', 'image', 'imageAlt', 'category']) if (!p[field]) problems.push(`${name}: ${field} is empty`);
  if (titles.has(p.title)) problems.push(`${name}: the title is used twice`);
  titles.add(p.title);
  for (const file of [p.image, p.icon, ...(p.sections || []).map(s => s.image)]) {
    if (!file || /^https?:/.test(file)) continue;
    const path = file.startsWith('/') ? file.slice(1) : 'img/projects/' + file;
    if (!existsSync(new URL(path, root))) problems.push(`${name}: ${path} does not exist`);
  }
  for (const field of ['link', 'source']) if (p[field] && !/^(https?:|\/)/.test(p[field])) problems.push(`${name}: ${field} should start with https:// or /`);
}
for (const problem of problems) console.error('✗ ' + problem);
if (problems.length) process.exit(1);
console.log(`✓ ${enabled.length} added ${enabled.length === 1 ? 'project' : 'projects'} ready`);
