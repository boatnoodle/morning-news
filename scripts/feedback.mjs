// อ่านความเห็น ชอบ/ไม่ชอบ จาก GitHub issue แล้วสรุปว่าผู้อ่านสนใจอะไร
//   gh api "repos/boatnoodle/morning-news/issues?state=open&creator=boatnoodle&per_page=100" > /tmp/issues.json
//   node scripts/feedback.mjs /tmp/issues.json            ดูก่อน ไม่เขียนไฟล์
//   node scripts/feedback.mjs /tmp/issues.json --apply    เขียน feedback/votes.json และ feedback/summary.md
// repo เป็น Public ใครก็เปิด issue ได้ จึงรับเฉพาะบัญชี OWNER และอ่านเฉพาะบล็อก news-feedback-v1 ข้อความอื่นไม่ถูกอ่านหรือพิมพ์ออกมา
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { load, CATEGORIES } from './lib.mjs';

const OWNER = 'boatnoodle', KEEP_DAYS = 365, RECENT_DAYS = 60, ENOUGH = 4;
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args[i + 1]; };
const root = resolve(opt('--root', join(dirname(fileURLToPath(import.meta.url)), '..')));
const today = opt('--today', new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(new Date()));
const input = args[0];
if (!input || input.startsWith('--')) { console.error('ใส่ไฟล์ issue: node scripts/feedback.mjs /tmp/issues.json'); process.exit(1); }
const issues = JSON.parse(readFileSync(input, 'utf8'));
if (!Array.isArray(issues)) { console.error('ไฟล์ issue ต้องเป็น array จาก gh api'); process.exit(1); }

const dir = join(root, 'feedback'), votesFile = join(dir, 'votes.json');
const votes = new Map(existsSync(votesFile) ? JSON.parse(readFileSync(votesFile, 'utf8')).map(v => [v.id, v]) : []);
const stories = new Map(load(root).stories.map(s => [s.id, s]));
const BLOCK = /(?:^|\n)```news-feedback-v1\n((?:[+\-0] \d{4}-\d{2}-\d{2}-[a-z0-9-]{1,80}\n){1,60})```(?=\n|$)/g;
const host = u => new URL(u).hostname.replace(/^www\./, '');

const close = [], counts = { other: 0, bad: [], unknown: 0, used: 0 };
for (const x of [...issues].sort((a, b) => a.number - b.number)) {
  if (x?.user?.login !== OWNER || x.pull_request) { counts.other++; continue; }
  const found = typeof x.body === 'string' && x.body.length < 20000 ? [...x.body.replace(/\r\n/g, '\n').matchAll(BLOCK)] : [];
  if (found.length !== 1 || !Number.isInteger(x.number) || isNaN(Date.parse(x.created_at))) { counts.bad.push(x.number); continue; }
  const at = new Date(x.created_at).toISOString();
  for (const line of found[0][1].trimEnd().split('\n')) {
    const id = line.slice(2), old = votes.get(id), s = stories.get(id);
    if (!s && !old) { counts.unknown++; continue; }
    if (old && old.at > at) continue; // มีคำตอบใหม่กว่าอยู่แล้ว
    const about = s ? { title: s.title, category: s.category, tags: s.tags, tickers: s.tickers, sources: [...new Set(s.sources.map(y => host(y[1])))] } : old;
    votes.set(id, { ...about, id, v: { '+': 1, '-': -1, 0: 0 }[line[0]], at }); // 0 = ยกเลิก เก็บไว้กัน issue เก่ามาทับ
    counts.used++;
  }
  close.push(x.number);
}

const ago = n => new Date(Date.parse(today + 'T00:00:00Z') - n * 864e5).toISOString();
const list = [...votes.values()].filter(v => v.at >= ago(KEEP_DAYS)).sort((a, b) => b.at.localeCompare(a.at) || a.id.localeCompare(b.id));
const live = list.filter(v => v.v), day = at => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(new Date(at));
// ป้ายบอกทิศทาง ต้องมีอย่างน้อย ENOUGH ครั้งจากข่าวอย่างน้อย 2 ฉบับใน RECENT_DAYS วัน ไม่อย่างนั้นถือว่ายังบอกไม่ได้
function table(title, keys) {
  const rows = new Map();
  for (const v of live) for (const k of new Set(keys(v))) {
    const r = rows.get(k) || rows.set(k, { up: 0, down: 0, allUp: 0, allDown: 0, issues: new Set(), last: v.at }).get(k);
    v.v > 0 ? r.allUp++ : r.allDown++;
    if (v.at >= ago(RECENT_DAYS)) { v.v > 0 ? r.up++ : r.down++; r.issues.add(v.id.slice(0, 10)); }
  }
  if (!rows.size) return '';
  const read = r => { const n = r.up + r.down; if (n < ENOUGH || r.issues.size < 2) return 'unclear'; return r.up / n >= .7 ? 'more' : r.up / n <= .3 ? 'less' : 'mixed'; };
  const out = [...rows].sort((a, b) => (b[1].up + b[1].down) - (a[1].up + a[1].down) || (b[1].allUp + b[1].allDown) - (a[1].allUp + a[1].allDown) || a[0].localeCompare(b[0])).slice(0, 40);
  return `\n## ${title}\n\n| | signal | like ${RECENT_DAYS}d | dislike ${RECENT_DAYS}d | like all | dislike all | last |\n|---|---|---|---|---|---|---|\n` +
    out.map(([k, r]) => `| ${k.replace(/\|/g, '/')} | ${read(r)} | ${r.up} | ${r.down} | ${r.allUp} | ${r.allDown} | ${day(r.last)} |`).join('\n') + '\n';
}
const recent = v => live.filter(x => x.v === v).slice(0, 15).map(x => `- ${day(x.at)} [${x.category}] ${x.title}`).join('\n') || '- none';
const summary = `# Reader feedback\n\nWritten by scripts/feedback.mjs. Do not edit. Updated ${today}.\n\n${live.filter(v => v.v > 0).length} likes and ${live.filter(v => v.v < 0).length} dislikes in the last ${KEEP_DAYS} days. A story without a vote is not a dislike. Signals need at least ${ENOUGH} votes from 2 or more issues in ${RECENT_DAYS} days; \`unclear\` means too few to act on.\n`
  + table('Category', v => [`${v.category} (${CATEGORIES[v.category] || '-'})`]) + table('Tag', v => v.tags) + table('Ticker', v => v.tickers) + table('Source', v => v.sources)
  + `\n## Latest likes\n\n${recent(1)}\n\n## Latest dislikes\n\n${recent(-1)}\n`;

const apply = args.includes('--apply');
if (apply) {
  mkdirSync(dir, { recursive: true });
  writeFileSync(votesFile, list.length ? '[\n' + list.map(v => JSON.stringify(v)).join(',\n') + '\n]\n' : '[]\n');
  writeFileSync(join(dir, 'summary.md'), summary);
}
console.log(`used ${counts.used} choices | unknown stories ${counts.unknown} | not from ${OWNER} ${counts.other} | no valid block ${counts.bad.length ? counts.bad.map(n => '#' + n).join(' ') : 0}`);
console.log(`close after push: ${close.join(' ') || 'none'}`);
if (!apply) console.log('dry run, nothing written. Add --apply');
