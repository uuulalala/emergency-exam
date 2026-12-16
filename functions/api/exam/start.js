import { json, body, now, shuffle } from '../../_lib/http.js';
export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: '数据库未绑定，请先配置 D1。' }, 500);
  const data = await body(request);
  const name = String(data.name || '').trim();
  const phone = String(data.phone || '').replace(/\s/g, '');
  if (name.length < 2 || name.length > 30) return json({ error: '请输入2至30个字符的姓名。' }, 400);
  if (!/^1\d{10}$/.test(phone)) return json({ error: '请输入有效的11位手机号码。' }, 400);
  const rows = await env.DB.prepare('SELECT id, question, options_json FROM questions WHERE enabled = 1').all();
  if (!rows.results || rows.results.length < 50) return json({ error: '题库不足50题，请联系管理员。' }, 500);
  const selected = shuffle(rows.results).slice(0, 50);
  const ids = selected.map(x => x.id);
  const examId = crypto.randomUUID();
  const started = now();
  await env.DB.prepare(`INSERT INTO exam_sessions (id, name, phone, question_ids_json, status, started_at) VALUES (?, ?, ?, ?, 'in_progress', ?)`)
    .bind(examId, name, phone, JSON.stringify(ids), started).run();
  return json({ examId, name, questions: selected.map(q => ({ id: q.id, question: q.question, options: JSON.parse(q.options_json) })) });
}
