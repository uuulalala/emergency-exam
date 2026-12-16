import { json, body, now } from '../../_lib/http.js';
export async function onRequestPost({ request, env }) {
  const data = await body(request);
  const examId = String(data.examId || '');
  const answers = data.answers && typeof data.answers === 'object' ? data.answers : {};
  if (!/^[0-9a-f-]{36}$/i.test(examId)) return json({ error: '考试编号无效。' }, 400);
  const session = await env.DB.prepare('SELECT * FROM exam_sessions WHERE id = ?').bind(examId).first();
  if (!session) return json({ error: '考试记录不存在。' }, 404);
  if (session.status === 'submitted') return json({ result: { name: session.name, score: session.score, correct: session.correct_count, wrong: session.wrong_count, blank: session.blank_count, total: 50, submittedAt: session.submitted_at }, alreadySubmitted: true });
  const ids = JSON.parse(session.question_ids_json);
  const rows = await env.DB.prepare(`SELECT id, answer FROM questions WHERE id IN (${ids.map(() => '?').join(',')})`).bind(...ids).all();
  const key = new Map(rows.results.map(r => [String(r.id), r.answer]));
  let correct = 0, wrong = 0, blank = 0;
  const clean = {};
  for (const id of ids) {
    const a = String(answers[id] || '').toUpperCase();
    if (!['A','B','C','D'].includes(a)) { blank++; continue; }
    clean[id] = a;
    if (a === key.get(String(id))) correct++; else wrong++;
  }
  const submitted = now();
  const score = correct;
  await env.DB.prepare(`UPDATE exam_sessions SET answers_json = ?, score = ?, correct_count = ?, wrong_count = ?, blank_count = ?, status = 'submitted', submitted_at = ? WHERE id = ? AND status = 'in_progress'`)
    .bind(JSON.stringify(clean), score, correct, wrong, blank, submitted, examId).run();
  return json({ result: { name: session.name, score, correct, wrong, blank, total: ids.length, submittedAt: submitted } });
}
