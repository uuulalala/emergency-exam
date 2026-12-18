
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // API 测试
    if (url.pathname === "/api/health") {
      return Response.json({
        code: 200,
        message: "emergency-exam Worker 运行正常",
        database: !!env.DB
      });
    }

    // D1 数据库测试
    if (url.pathname === "/api/db-test") {
      try {
        const result = await env.DB
          .prepare("SELECT 1 AS value")
          .first();

        return Response.json({
          code: 200,
          message: "D1 数据库连接成功",
          data: result
        });
      } catch (error) {
        return Response.json({
          code: 500,
          message: error.message
        }, { status: 500 });
      }
    }

    // 其他请求交给静态资源
    return env.ASSETS.fetch(request);
  }
};
