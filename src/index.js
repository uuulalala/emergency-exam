import { onRequestPost as examStart } from "../functions/api/exam/start.js";
import { onRequestPost as examSubmit } from "../functions/api/exam/submit.js";
import { onRequestPost as adminLogin } from "../functions/api/admin/login.js";
import { onRequestGet as adminStats } from "../functions/api/admin/stats.js";
import { onRequestGet as adminResults } from "../functions/api/admin/results.js";
import { onRequestGet as adminExport } from "../functions/api/admin/export.js";

const routes = new Map([
  ["POST /api/exam/start", examStart],
  ["POST /api/exam/submit", examSubmit],
  ["POST /api/admin/login", adminLogin],
  ["GET /api/admin/stats", adminStats],
  ["GET /api/admin/results", adminResults],
  ["GET /api/admin/export", adminExport]
]);

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...headers
    }
  });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // 所有 /api 请求均由 Worker 处理，避免误落入静态资源处理。
    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      const handler = routes.get(`${request.method.toUpperCase()} ${url.pathname}`);
      if (!handler) {
        const allowed = [...routes.keys()]
          .filter((key) => key.endsWith(` ${url.pathname}`))
          .map((key) => key.split(" ")[0]);
        if (allowed.length) {
          return json({ error: "请求方法不允许。" }, 405, { allow: allowed.join(", ") });
        }
        return json({ error: "接口不存在。" }, 404);
      }

      if (!env.DB) {
        return json({ error: "数据库未绑定，请检查 Worker 的 D1 绑定（变量名必须为 DB）。" }, 500);
      }

      try {
        // 兼容原 Pages Functions 的 context 参数结构。
        return await handler({ request, env, params: {}, data: {}, waitUntil: (promise) => ctx.waitUntil(promise) });
      } catch (error) {
        console.error("API error:", url.pathname, error);
        return json({ error: "服务器处理请求失败，请稍后重试。" }, 500);
      }
    }

    // 非 API 请求交给 Worker Static Assets。
    return env.ASSETS.fetch(request);
  }
};
