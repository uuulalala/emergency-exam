import { json } from '../../_lib/http.js';
import { verifyAdmin } from '../../_lib/auth.js';
export async function onRequestGet({ request, env }) {
  if (!(await verifyAdmin(request, env.JWT_SECRET))) return json({ error: '未授权，请重新登录。' }, 401);
  const s = await env.DB.prepare(`SELECT COUNT(*) AS total, SUM(CASE WHEN status='submitted' THEN 1 ELSE 0 END) AS submitted, ROUND(AVG(CASE WHEN status='submitted' THEN score END), 1) AS avg_score, MAX(score) AS max_score, ROUND(100.0 * SUM(CASE WHEN status='submitted' AND score >= 30 THEN 1 ELSE 0 END) / NULLIF(SUM(CASE WHEN status='submitted' THEN 1 ELSE 0 END),0), 1) AS pass_rate FROM exam_sessions`).first();
  return json(s);
}
