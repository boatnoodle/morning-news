// node scripts/build.mjs  อ่าน content/ แล้วสร้าง docs/ (index.html, news.json, รูป)
import { mkdirSync, rmSync, writeFileSync, copyFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { load } from './lib.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { days, stories, images, errors } = load(root);
if (errors.length) { console.error('หยุดสร้างเว็บ พบปัญหา:\n- ' + errors.join('\n- ')); process.exit(1); }
if (!stories.length) { console.error('ไม่มีข่าวใน content/'); process.exit(1); }

const docs = join(root, 'docs');
rmSync(docs, { recursive: true, force: true });
mkdirSync(docs, { recursive: true });
writeFileSync(join(docs, '.nojekyll'), '');
copyFileSync(join(root, 'site/index.html'), join(docs, 'index.html'));
writeFileSync(join(docs, 'news.json'), '[\n' + [...days, ...stories].map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
for (const [from, to] of images) { mkdirSync(dirname(join(docs, to)), { recursive: true }); copyFileSync(from, join(docs, to)); }
console.log(`สร้างแล้ว ${days.length} ฉบับ ${stories.length} ข่าว ${images.length} รูป ฉบับล่าสุด ${days[0].day}`);
console.log(['index.html', 'news.json', ...images.map(i => i[1])].map(f => 'docs/' + f).join('\n'));
