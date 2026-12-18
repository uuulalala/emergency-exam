
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // 测试 D1 数据库连接
    if (url.pathname === "/api/db-test") {
      try {
        const result = await env.DB
          .prepare("SELECT 1 AS test")
          .first();

        return Response.json({
          code: 200,
          msg: "D1 数据库连接成功",
          data: result
        });
      } catch (error) {
        return Response.json({
          code: 500,
          msg: "数据库连接失败",
          error: error.message
        }, { status: 500 });
      }
    }

    // 其他请求交给静态资源处理
    return env.ASSETS.fetch(request);
  }
};
