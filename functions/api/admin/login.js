import { json, body } from '../../_lib/http.js';
import { signAdminToken } from '../../_lib/auth.js';
export async function onRequestPost({ request, env }) {
  const data = await body(request);
  if (!env.ADMIN_PASSWORD || !env.JWT_SECRET) return json({ error: '管理员密钥尚未配置，请联系系统维护人员。' }, 500);
  const password = String(data.password || '');
  if (password.length > 200 || password !== env.ADMIN_PASSWORD) return json({ error: '管理员密码错误。' }, 401);
  return json({ token: await signAdminToken(env.JWT_SECRET), expiresIn: 28800 });
}
