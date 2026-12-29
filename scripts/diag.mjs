// ชั่วคราว: หาสาเหตุ 503 ลบก่อนขึ้น main
const key = process.env.GEMINI_API_KEY.trim(), V = 'https://www.youtube.com/watch?v=iG5mGnMM0zc';
const L = { type: 'static', fps: 0.1, content_layers: ['audio', 'frames'] }, T = { type: 'static', content_layers: ['transcript'] };
const t = [['gemini-3-flash-preview'], ['gemini-3-flash-preview', L], ['gemini-3.1-flash-lite', L], ['gemini-3.8-flash']]; const unused = [['gemini-3.8-flash'], ['gemini-3.6-flash'], ['gemini-3.5-flash-lite'], ['gemini-3.8-flash', 'auto'], ['gemini-3.6-flash', 'auto'], ['gemini-3.8-flash', T], ['gemini-3.5-flash-lite', L], ['gemini-3.5-flash-lite', L, 'high']];
await Promise.all(t.map(async ([model, p, think]) => {
  const a = Date.now(); let out;
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1/interactions', { method: 'POST', signal: AbortSignal.timeout(150000), headers: { 'x-goog-api-key': key, 'content-type': 'application/json' },
      body: JSON.stringify({ model, store: false, ...(think && { generation_config: { thinking_level: think } }), input: [...(p ? [{ type: 'video', uri: V, mime_type: 'video/mp4', resolution: 'low', processing: p }] : []), { type: 'text', text: p ? 'In one sentence: what is this video about?' : 'Say ok.' }] }) });
    const j = await r.json(), m = String(j.error?.message ?? '').toLowerCase();
    out = [r.status, j.status ?? '', JSON.stringify(j.usage ?? {}).slice(0, 200), ['overloaded', 'high demand', 'capacity', 'temporar', 'quota', 'free tier', 'rate', 'video', 'youtube', 'deadline', 'verif', 'not supported', 'billing'].filter(w => m.includes(w)).join('/')];
  } catch (e) { out = [e.name]; }
  console.log('DIAG', model, JSON.stringify(p ?? 'text'), think ?? '', Math.round((Date.now() - a) / 1000) + 's', ...out);
}));
