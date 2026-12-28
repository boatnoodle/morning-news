// ลบข่าวเก่า: node scripts/cleanup.mjs            ดูรายการก่อน ไม่ลบจริง
//            node scripts/cleanup.mjs --apply    ลบจริง
//            --days 31   เก็บย้อนหลังกี่วัน (ค่าเริ่มต้น 31)
//            --today 2027-02-01   ใช้ทดสอบ
// แตะเฉพาะโฟลเดอร์ content/YYYY-MM-DD (ข่าวและรูปของวันนั้น) และเก็บฉบับล่าสุดไว้เสมอ
import { readdirSync, rmSync, statSync, lstatSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DAY } from './lib.mjs';

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args[i + 1]; };
const root = resolve(opt('--root', join(dirname(fileURLToPath(import.meta.url)), '..')));
const keep = Number(opt('--days', 31));
const today = opt('--today', new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(new Date()));
if (!Number.isInteger(keep) || keep < 7) { console.error('--days ต้องเป็นจำนวนเต็มตั้งแต่ 7 ขึ้นไป'); process.exit(1); }
if (!DAY.test(today)) { console.error('--today ต้องเป็น YYYY-MM-DD'); process.exit(1); }

const base = join(root, 'content');
const cutoff = new Date(Date.parse(today + 'T00:00:00Z') - keep * 864e5).toISOString().slice(0, 10);
const all = readdirSync(base).filter(d => DAY.test(d) && lstatSync(join(base, d)).isDirectory()).sort();
const old = all.slice(0, -1).filter(d => d < cutoff);
const size = p => readdirSync(p, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? size(join(p, e.name)) : statSync(join(p, e.name)).size), 0);
let bytes = 0;
for (const d of old) { bytes += size(join(base, d)); console.log(`${args.includes('--apply') ? 'ลบ' : 'จะลบ'} content/${d}`); if (args.includes('--apply')) rmSync(join(base, d), { recursive: true }); }
console.log(`เก็บตั้งแต่ ${cutoff} | ${old.length} จาก ${all.length} ฉบับ | ${(bytes / 1024).toFixed(1)} KB${args.includes('--apply') ? '' : ' | ยังไม่ได้ลบ ใส่ --apply เพื่อลบจริง'}`);
