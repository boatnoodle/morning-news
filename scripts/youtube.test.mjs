// node --test scripts/youtube.test.mjs   ใช้ข้อมูลสมมติ ไม่ต่อเน็ต ไม่ใช้ key จริง
import test from 'node:test';
import assert from 'node:assert/strict';
import { run, clean, seconds } from './youtube.mjs';

const NOW = Date.parse('2026-12-30T22:23:00Z'), KEYS = { ytKey: 'YT-SECRET', geminiKey: 'GM-SECRET' };
const channels = [{ id: 'UCbRP3c757lWg9M-U7TyEkXA', name: 'Theo (t3.gg)', tag: 'Theo', max_new_per_run: 3 }];
const vid = (id, hoursAgo, extra = {}) => ({ id, at: new Date(NOW - hoursAgo * 3600e3).toISOString().replace('.000', ''), dur: 'PT30M', live: 'none', priv: 'public', ...extra });
const answer = { headline: 'A made-up release', summary: 'Own words. See https://evil.example/x now.', topics: ['Bun'], sponsor: 'Acme', interests: '',
  points: [{ text: 'Version 9 <b>ships</b>', kind: 'fact', time: '03:10', check: 'Bun release post' }, { text: 'He likes it', kind: 'weird', time: 'soon', check: '' }] };
const reply = (status, body) => new Response(JSON.stringify(body), { status });
const good = (tokens = 72000, a = answer) => reply(200, { status: 'completed', usage: { total_input_tokens: tokens, total_tokens: tokens + 900 },
  steps: [{ type: 'thought' }, { type: 'model_output', content: [{ type: 'text', text: JSON.stringify(a) }] }] });

function world(videos, gemini = () => good(), youtube) {
  const calls = [], logs = [], slept = [];
  const fetch = async (url, init) => {
    const u = new URL(url); calls.push({ url, init, body: init.body && JSON.parse(init.body) });
    if (u.host === 'generativelanguage.googleapis.com') return gemini(calls.at(-1).body, calls);
    const y = youtube?.(u); if (y) return y;
    if (u.pathname.endsWith('/channels')) return reply(200, { items: [{ snippet: { title: 'Theo - t3.gg', customUrl: '@t3dotgg' }, contentDetails: { relatedPlaylists: { uploads: 'UUx' } } }] });
    if (u.pathname.endsWith('/playlistItems')) return reply(200, { items: videos.map(v => ({ contentDetails: { videoId: v.id, videoPublishedAt: v.at } })) });
    const ids = u.searchParams.get('id').split(',');
    return reply(200, { items: videos.filter(v => ids.includes(v.id)).map(v => ({ id: v.id, snippet: { title: v.title ?? 'T', publishedAt: v.at, liveBroadcastContent: v.live }, contentDetails: { duration: v.dur }, status: { privacyStatus: v.priv } })) });
  };
  return { calls, logs, slept, go: prev => run({ channels, prev, ...KEYS, fetch, now: () => NOW, log: s => logs.push(s), sleep: async ms => { slept.push(ms); } }), asked: () => calls.filter(c => c.body) };
}

test('คลิปใหม่ถูกสรุป คลิปเก่า สด สั้น ไม่สาธารณะถูกข้าม', async () => {
  const w = world([vid('aaaaaaaaaaa', 5), vid('bbbbbbbbbbb', 100), vid('ccccccccccc', 5, { live: 'live', dur: 'P0D' }), vid('ddddddddddd', 5, { dur: 'PT45S' }), vid('eeeeeeeeeee', 5, { priv: 'unlisted' })]);
  const r = await w.go();
  assert.deepEqual(r.videos.map(v => v.id), ['aaaaaaaaaaa']); assert.deepEqual(r.problems, []);
  const v = r.videos[0];
  assert.equal(v.seconds, 1800); assert.equal(v.url, 'https://www.youtube.com/watch?v=aaaaaaaaaaa');
  assert.ok(!JSON.stringify(v).includes('evil.example') && !v.points[0].text.includes('<'));
  assert.deepEqual([v.points[1].kind, v.points[1].time], ['opinion', '']);
});
test('key ไปทาง header เท่านั้น ไม่อยู่ใน URL log หรือผลลัพธ์', async () => {
  const w = world([vid('aaaaaaaaaaa', 5)]), r = await w.go();
  assert.ok(!/SECRET/.test(JSON.stringify([r, w.logs, w.calls.map(c => [c.url, c.body])])));
  assert.ok(w.calls.every(c => c.init.headers['x-goog-api-key'] === (c.body ? 'GM-SECRET' : 'YT-SECRET')));
});
test('คลิปที่สรุปแล้วไม่ถูกสรุปซ้ำ และหลุดเมื่อเกิน 72 ชั่วโมง', async () => {
  const prev = { videos: [{ ...vid('aaaaaaaaaaa', 5), published: vid('', 5).at, summary: 'old', model: 'gemini-3.8-flash', channel: channels[0].name }, { id: 'zzzzzzzzzzz', published: vid('', 80).at, summary: 'x', model: 'gemini-3.8-flash', channel: channels[0].name }] };
  const w = world([vid('aaaaaaaaaaa', 5)]), r = await w.go(prev);
  assert.equal(w.asked().length, 0); assert.deepEqual(r.videos.map(v => [v.id, v.summary]), [['aaaaaaaaaaa', 'old']]);
});
test('จำกัด 3 คลิปใหม่ต่อรอบ', async () => {
  const w = world([1, 2, 3, 4, 5].map(n => vid(String(n).repeat(11), n))); assert.equal((await w.go()).videos.length, 3); assert.equal(w.asked().length, 3);
});
test('โควตาเต็มไปใช้รุ่นสำรอง ถ้ายังไม่ได้ถือเป็นปัญหาชั่วคราว', async () => {
  const full = () => reply(429, { error: { code: 'resource_exhausted', message: 'project 12345 leaked' } });
  let w = world([vid('aaaaaaaaaaa', 5)], b => b.model.includes('lite') ? good() : full());
  assert.equal((await w.go()).videos.length, 1); assert.deepEqual(w.asked().map(c => c.body.model.slice(7, 10)), ['3.8', '3.8', '3.6', '3.5']); assert.deepEqual(w.slept, [20000]);
  assert.equal(w.asked().at(-1).body.generation_config.thinking_level, 'high');
  w = world([vid('aaaaaaaaaaa', 5)], full); const r = await w.go();
  assert.deepEqual(r.problems.map(p => [p.status, p.code, p.retry]), [[429, 'resource_exhausted', true]]);
  assert.ok(!JSON.stringify([r, w.logs]).includes('12345'));
});
test('400 ลองแบบ auto ส่วน key ผิดหยุดทันทีและต้องแก้', async () => {
  let w = world([vid('aaaaaaaaaaa', 5)], b => b.input[0].processing === 'auto' ? good(9000) : reply(400, { error: { code: 'invalid_argument' } }));
  assert.equal((await w.go()).videos.length, 1);
  w = world([vid('aaaaaaaaaaa', 5)], () => reply(403, { error: { code: 'permission_denied' } }));
  assert.equal((await w.go()).problems[0].retry, false); assert.equal(w.asked().length, 1);
});
test('คำตอบที่ไม่ได้มาจากการอ่านคลิปถูกทิ้ง', async () => {
  for (const g of [() => good(300), () => good(72000, { ...answer, summary: '', points: [] }), () => reply(200, { status: 'completed', steps: [] })])
    { const r = await world([vid('aaaaaaaaaaa', 5)], g).go(); assert.equal(r.videos.length, 0); assert.equal(r.problems.length, 1); }
});
test('YouTube ล่ม ใช้สรุปรอบก่อนที่ยังไม่เก่า', async () => {
  const prev = { videos: [{ id: 'aaaaaaaaaaa', published: vid('', 5).at, summary: 'old', model: 'gemini-3.5-flash-lite', channel: channels[0].name }] };
  const r = await world([], undefined, () => reply(403, { error: { errors: [{ reason: 'quotaExceeded' }] } })).go(prev);
  assert.equal(r.videos.length, 1); assert.deepEqual([r.problems[0].code, r.problems[0].retry], ['quotaExceeded', false]);
});
test('สรุปจากรุ่นเล็กถูกทำใหม่ด้วยรุ่นหลัก และไม่หายถ้ารุ่นหลักยังไม่ว่าง', async () => {
  const prev = { videos: [{ id: 'aaaaaaaaaaa', published: vid('', 5).at, summary: 'old', model: 'gemini-3.5-flash-lite', channel: channels[0].name }] };
  let r = await world([vid('aaaaaaaaaaa', 5)]).go(prev); assert.deepEqual([r.videos.length, r.videos[0].model, r.videos[0].summary !== 'old'], [1, 'gemini-3.8-flash', true]);
  const w = world([vid('aaaaaaaaaaa', 5)], b => b.model.includes('lite') ? good() : reply(503, {})); r = await w.go(prev);
  assert.deepEqual([r.videos[0].summary, r.problems.length, w.asked().some(c => c.body.model.includes('lite'))], ['old', 0, false]);
  r = await world([vid('aaaaaaaaaaa', 5)], () => reply(403, {})).go(prev); assert.deepEqual([r.videos[0].summary, r.problems.length], ['old', 1]);
});
test('ประเด็นที่มาจากช่วงโฆษณาถูกตัด', async () => {
  const points = [...answer.points, { text: 'Builds are faster with ACME runners', kind: 'fact', time: '02:41', check: '' }];
  assert.equal((await world([vid('aaaaaaaaaaa', 5)], () => good(72000, { ...answer, points })).go()).videos[0].points.length, 2);
});
test('สรุปจากรุ่นที่เลิกใช้ไม่ถูกเก็บต่อ', async () => {
  const prev = { videos: [{ id: 'aaaaaaaaaaa', published: vid('', 5).at, summary: 'wrong', model: 'gemini-3.1-flash-lite', channel: channels[0].name }] };
  const r = await world([vid('aaaaaaaaaaa', 5)], () => reply(503, {})).go(prev); assert.deepEqual([r.videos.length, r.problems.length], [0, 1]);
});
test('หลายช่อง: สลับทีละคลิป มีเพดานความยาวรวม และช่องหนึ่งล่มไม่กระทบอีกช่อง', async () => {
  const two = [channels[0], { id: 'UCsecond', name: 'Second', speaker: 'Sam', tag: 'Sam', max_new_per_run: 3 }];
  const setup = (dur, broken) => {
    const all = { UUa: ['a1', 'a2', 'a3', 'a4'], UUb: ['b1'] }, asked = [], full = id => id.padEnd(11, '_');
    const fetch = async (url, init) => {
      const u = new URL(url), p = u.searchParams;
      if (init.body) { asked.push(JSON.parse(init.body).input[0].uri.split('v=')[1].slice(0, 2)); return good(720000, { ...answer, reacts_to: 'A post by Ann https://evil.example/' }); }
      if (u.pathname.endsWith('/channels')) return p.get('id') === broken ? reply(500, {}) : reply(200, { items: [{ snippet: {}, contentDetails: { relatedPlaylists: { uploads: p.get('id') === 'UCsecond' ? 'UUb' : 'UUa' } } }] });
      if (u.pathname.endsWith('/playlistItems')) return reply(200, { items: all[p.get('playlistId')].map((id, i) => ({ contentDetails: { videoId: full(id), videoPublishedAt: vid('', i + 1).at } })) });
      return reply(200, { items: p.get('id').split(',').map(id => ({ id, snippet: { title: 'T', publishedAt: vid('', +id[1]).at, liveBroadcastContent: 'none' }, contentDetails: { duration: dur }, status: { privacyStatus: 'public' } })) });
    };
    return { asked, go: () => run({ channels: two, ...KEYS, fetch, now: () => NOW, log() {}, sleep: async () => {} }) };
  };
  let w = setup('PT30M'), r = await w.go();
  assert.deepEqual(w.asked, ['a1', 'b1', 'a2', 'a3']); assert.deepEqual(r.problems, []);
  const b = r.videos.find(v => v.id.startsWith('b1')); assert.deepEqual([b.speaker, b.reacts_to.startsWith('A post by Ann'), b.reacts_to.includes('evil')], ['Sam', true, false]);
  w = setup('PT2H'); r = await w.go(); assert.deepEqual([w.asked, r.videos.length, r.problems.length], [['a1', 'b1'], 2, 0]);
  w = setup('PT30M', channels[0].id); r = await w.go(); assert.deepEqual([w.asked, r.problems.map(p => p.where)], [['b1'], ['Theo (t3.gg)']]);
});
test('ตัวช่วย', () => {
  assert.deepEqual(['PT1H2M3S', 'P0D', 'P1DT1S', undefined].map(seconds), [3723, 0, 86401, 0]);
  assert.equal(clean('a\n\n[b](www.x.co/y)\u202e c', 50), 'ab( c'.replace('ab', 'a b'));
});
