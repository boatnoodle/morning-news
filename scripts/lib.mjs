// อ่านไฟล์ Markdown ของข่าว ใช้ Node ล้วน ไม่ต้องติดตั้งแพ็กเกจ
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

export const CATEGORIES = {
  tech: 'เทคโนโลยี', stocks: 'หุ้นสหรัฐ', health: 'สุขภาพและยา',
  thai: 'การเมืองไทย', trending: 'กระแส', business: 'ธุรกิจ',
};
export const DAY = /^\d{4}-\d{2}-\d{2}$/;
const SOCIAL = /(^|\.)((x|twitter|facebook|instagram|tiktok|threads|reddit|youtube)\.(com|net)|youtu\.be)$/;
const VIDEO = /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/; // คลิปจาก sources/youtube-channels.json ใช้ได้เมื่อมีแหล่งอื่นยืนยันด้วย
// เว็บรวมโพสต์ ใช้เป็นแหล่งเดียวได้เฉพาะเรื่องที่ติดป้าย unconfirmed
const LEADS = /(^|\.)(theindependentai\.com|latent\.space|clauday\.com|digg\.com)$/;
const UNCONFIRMED_A_DAY = 3, LABEL = 'ยังไม่ยืนยัน';

function frontmatter(text, file) {
  const m = text.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`${file}: ไม่มีส่วนหัว ---`);
  const meta = {};
  let key;
  for (const line of m[1].split('\n')) {
    if (!line.trim()) continue;
    const item = line.match(/^\s+-\s+(.*)$/);
    if (item) { (meta[key] = Array.isArray(meta[key]) ? meta[key] : []).push(item[1].trim()); continue; }
    const kv = line.match(/^([a-z_]+):\s*(.*)$/);
    if (!kv) throw new Error(`${file}: อ่านบรรทัดนี้ไม่ได้: ${line}`);
    key = kv[1];
    const v = kv[2].trim();
    meta[key] = v.startsWith('[') && v.endsWith(']') ? v.slice(1, -1).split(',').map(s => s.trim()).filter(Boolean) : v;
  }
  return { meta, body: m[2].trim() };
}
const cells = s => s.split('|').map(x => x.trim());

export function load(root) {
  const errors = [], days = [], stories = [], images = [];
  const base = join(root, 'content');
  for (const day of readdirSync(base).filter(d => DAY.test(d)).sort().reverse()) {
    const files = readdirSync(join(base, day)).filter(f => f.endsWith('.md')).sort();
    let info = { title: '', body: '', figures: [], watch: [], note: '' };
    for (const f of files) {
      const file = `content/${day}/${f}`;
      try {
        const { meta, body } = frontmatter(readFileSync(join(base, day, f), 'utf8'), file);
        const need = k => { if (!meta[k] || !meta[k].length) throw new Error(`${file}: ขาด ${k}`); };
        ['title', 'date'].forEach(need);
        if (!/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}\+07:00)?$/.test(meta.date) || isNaN(new Date(meta.date)))
          throw new Error(`${file}: date ต้องเป็น 2026-12-28 หรือ 2026-12-28T08:00+07:00`);
        if (f === '_day.md') {
          info = { title: meta.title, body, note: meta.figures_note || '',
            figures: (meta.figures || []).map(cells), watch: (meta.watch || []).map(cells) };
          continue;
        }
        ['category', 'tags', 'sources'].forEach(need);
        const name = f.match(/^\d{2}-([a-z0-9-]+)\.md$/);
        if (!name) throw new Error(`${file}: ชื่อไฟล์ต้องเป็น 01-english-slug.md`);
        if (!CATEGORIES[meta.category]) throw new Error(`${file}: category ต้องเป็น ${Object.keys(CATEGORIES).join(', ')}`);
        const sources = meta.sources.map(s => {
          const [label, url] = cells(s);
          if (!url || !/^https?:\/\//.test(url)) throw new Error(`${file}: source ต้องเป็น "ชื่อ | https://..."`);
          if (SOCIAL.test(new URL(url).hostname) && !VIDEO.test(url)) throw new Error(`${file}: ห้ามใช้โซเชียลเป็นแหล่งข่าว ${url}`);
          return [label, url];
        });
        if (sources.every(x => VIDEO.test(x[1]))) throw new Error(`${file}: ข่าวจากคลิปต้องมีแหล่งต้นทางอื่นอย่างน้อยหนึ่งแห่ง`);
        const s = { type: 'story', id: `${day}-${name[1]}`, day, title: meta.title, date: meta.date,
          category: meta.category, tags: meta.tags, tickers: meta.tickers || [], sources, body };
        const lead = x => LEADS.test(new URL(x[1]).hostname), leadsOnly = sources.every(x => lead(x) || VIDEO.test(x[1]));
        if (meta.unconfirmed !== undefined) {
          const [who, via, extra] = cells(String(meta.unconfirmed));
          if (!who || !via || extra !== undefined) throw new Error(`${file}: unconfirmed ต้องเป็น "ผู้โพสต์ | เว็บที่พบ"`);
          if (!sources.every(lead)) throw new Error(`${file}: เรื่องที่ติดป้ายใช้ได้เฉพาะหน้าของเว็บรวมโพสต์เป็นแหล่ง ถ้ามีต้นทางอื่นแล้วให้เอาป้ายออก`);
          if (s.category !== 'tech' || s.tickers.length) throw new Error(`${file}: เรื่องที่ติดป้ายต้องอยู่หมวด tech และไม่มี tickers`);
          s.unconfirmed = [who, via];
          s.tags = [...new Set([...s.tags, 'Unconfirmed'])];
        } else if (leadsOnly) throw new Error(`${file}: มีแต่เว็บรวมโพสต์เป็นแหล่ง ต้องหาต้นทาง หรือติดป้าย unconfirmed`);
        if (meta.bars) s.bars = meta.bars.map(b => { const [l, v, t] = cells(b);
          if (!(+v >= 0)) throw new Error(`${file}: bars ต้องเป็น "ชื่อ | ตัวเลข | ข้อความ"`); return [l, +v, t || v]; });
        if (meta.image) {
          if (!/^[a-z0-9-]+\.(png|jpg|jpeg|webp|gif)$/.test(meta.image) || !existsSync(join(base, day, meta.image)))
            throw new Error(`${file}: ไม่พบรูป ${meta.image}`);
          if (!meta.image_credit) throw new Error(`${file}: ใส่รูปต้องมี image_credit`);
          s.image = `img/${day}/${meta.image}`; s.credit = meta.image_credit;
          images.push([join(base, day, meta.image), s.image]);
        }
        stories.push(s);
      } catch (e) { errors.push(e.message); }
    }
    days.push({ type: 'day', day, ...info });
  }
  const ids = new Set(stories.map(s => s.id)), oldest = days.at(-1)?.day ?? '';
  if (ids.size !== stories.length) errors.push('มี slug ซ้ำในวันเดียวกัน');
  for (const d of days) d.watch.forEach(w => { if (w[2] && !ids.has(`${d.day}-${w[2]}`)) errors.push(`content/${d.day}/_day.md: watch ชี้ไปข่าวที่ไม่มี ${w[2]}`); });
  const shaky = new Set(stories.filter(s => s.unconfirmed).map(s => s.id));
  for (const d of days) {
    // เรื่องประจำทุกฉบับ ดู sources/memory-cycle.md
    if (d.day >= '2027-01-03' && !stories.some(s => s.id === `${d.day}-memory-watch`)) errors.push(`content/${d.day}: ขาดเรื่องประจำ NN-memory-watch.md`);
    const n = stories.filter(s => s.unconfirmed && s.day === d.day).length;
    if (n > UNCONFIRMED_A_DAY) errors.push(`content/${d.day}: เรื่องที่ติดป้ายมี ${n} เรื่อง ลงได้ไม่เกิน ${UNCONFIRMED_A_DAY}`);
    for (const line of d.body.split('\n')) for (const m of line.matchAll(/\(#s-([^)]+)\)/g))
      if (shaky.has(m[1]) && !line.includes(LABEL)) errors.push(`content/${d.day}/_day.md: บรรทัดที่ลิงก์ไป ${m[1]} ต้องมีคำว่า ${LABEL}`);
  }
  // ลิงก์ภายในที่ชี้ไปฉบับซึ่งถูกลบแล้วจะกลายเป็นข้อความธรรมดา ส่วนที่พิมพ์ผิดจะฟ้อง
  for (const s of [...stories, ...days]) s.body = s.body.replace(/\[([^\]]+)\]\(#s-([^)]+)\)/g, (all, t, id) => {
    if (ids.has(id)) return all;
    if (id.slice(0, 10) >= oldest) errors.push(`${s.id || s.day}: ลิงก์ภายในไม่มีปลายทาง ${id}`);
    return t;
  });
  return { days, stories, images, errors };
}
