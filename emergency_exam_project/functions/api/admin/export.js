import { json } from '../../_lib/http.js';
import { verifyAdmin } from '../../_lib/auth.js';
export async function onRequestGet({ request, env }) {
  if (!(await verifyAdmin(request, env.JWT_SECRET))) return json({ error: '未授权，请重新登录。' }, 401);
  const rows = await env.DB.prepare(`SELECT name, phone, score, correct_count, wrong_count, blank_count, status, started_at, submitted_at FROM exam_sessions ORDER BY COALESCE(submitted_at, started_at) DESC`).all();
  return json({ rows: rows.results });
}
