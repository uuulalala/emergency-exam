import { json } from '../../_lib/http.js';
import { verifyAdmin } from '../../_lib/auth.js';
export async function onRequestGet({ request, env }) {
  if (!(await verifyAdmin(request, env.JWT_SECRET))) return json({ error: '未授权，请重新登录。' }, 401);
  const url = new URL(request.url);
  const page = Math.max(1, Math.min(100000, Number(url.searchParams.get('page') || 1)));
  const size = Math.max(1, Math.min(200, Number(url.searchParams.get('size') || 50)));
  const keyword = (url.searchParams.get('keyword') || '').trim().slice(0, 40);
  const where = keyword ? 'WHERE name LIKE ? OR phone LIKE ?' : '';
  const args = keyword ? [`%${keyword}%`, `%${keyword}%`] : [];
  const count = await env.DB.prepare(`SELECT COUNT(*) AS total FROM exam_sessions ${where}`).bind(...args).first();
  const rows = await env.DB.prepare(`SELECT id, name, phone, score, correct_count, wrong_count, blank_count, status, started_at, submitted_at FROM exam_sessions ${where} ORDER BY COALESCE(submitted_at, started_at) DESC LIMIT ? OFFSET ?`)
    .bind(...args, size, (page - 1) * size).all();
  return json({ total: count.total, page, size, rows: rows.results });
}
