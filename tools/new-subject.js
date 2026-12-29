// node tools/new-subject.js <id> "<Title>" [#colour]   Copies the template and registers it.
import { cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';

const [id, title, color = '#7cc4ff'] = process.argv.slice(2), dir = `subjects/${id}`, index = 'subjects/index.js';
const stop = m => { console.error(m); process.exit(1); };
if (!/^[a-z0-9]+$/.test(id ?? '') || !title) stop('Usage: node tools/new-subject.js <id> "<Title>" [#colour]. The id is lower-case letters and digits only.');
if (/['\\\n]/.test(title) || !/^#[0-9a-f]{6}$/i.test(color)) stop('The title can’t contain a straight quote or backslash, and the colour must look like #7cc4ff.');
if (!existsSync(index)) stop('Run this from the top folder of the repo.');
if (existsSync(dir)) stop(`${dir} already exists.`);
cpSync('templates/subject', dir, { recursive: true });
const f = `${dir}/subject.js`;
writeFileSync(f, readFileSync(f, 'utf8').replace("id: 'template'", `id: '${id}'`).replace("title: 'Template'", `title: '${title}'`));
writeFileSync(index, readFileSync(index, 'utf8').replace(/\n\];/, `\n  { id: '${id}', title: '${title}', color: '${color}', load: () => import('./${id}/subject.js') },\n];`));
console.log(`Made ${dir} with one sample lesson and added it to ${index}.\nNext: node tools/check.js ${id}`);
