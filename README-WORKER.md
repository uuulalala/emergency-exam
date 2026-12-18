# 应急常识在线考试系统（Cloudflare Workers + Static Assets + D1）

本版本是在原 Pages 项目基础上迁移的 Worker 版本：保留原来的 public 前端、Pages Functions 业务处理文件、D1 表结构和题库数据；新增 `src/index.js` 将原 Functions 适配为 Worker 路由。不会重写抽题、判分、管理员统计等业务逻辑。

## 目录

- `public/`：原考生端、管理员端静态页面及资源
- `functions/api/`：原 Pages Functions 业务处理代码（由 Worker 入口直接复用）
- `functions/_lib/`：原 HTTP、JWT 工具
- `src/index.js`：Worker 入口和 API 路由
- `wrangler.toml`：Worker、静态资源、D1 绑定配置
- `migrations/`：原 D1 初始化及题库 SQL
- `source-data/`：原题库源数据，不会发布到网站静态目录

## 1. 配置 D1

编辑 `wrangler.toml`，将 `database_id` 替换为原来 `emergency-exam-db` 的真实数据库 ID。

**如果原 Pages 项目已经使用这个 D1 数据库并且数据正常，直接复用原数据库，不要重新创建数据库，也不要重复执行初始化 SQL。**

只有在新建了空 D1 数据库时，才执行：

```bash
npx wrangler d1 execute emergency-exam-db --remote --file=./migrations/0001_init.sql
npx wrangler d1 execute emergency-exam-db --remote --file=./migrations/0002_seed_questions.sql
```

## 2. 配置 Worker Secrets

Pages 项目的 Secrets 不会自动成为 Worker 的 Secrets。需要在 Worker `emergency-exam` 的 Settings → Variables and Secrets 中重新添加：

- `ADMIN_PASSWORD`：管理员登录密码
- `JWT_SECRET`：至少 32 字节的随机高强度签名密钥

也可以使用 Wrangler：

```bash
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put JWT_SECRET
```

生产环境必须配置这两个值。不要写入 `wrangler.toml`、前端文件或 Git 仓库。

## 3. GitHub 自动部署

在 Cloudflare Workers & Pages 中创建 Worker，选择 Connect to Git / GitHub，连接本仓库，并设置：

- Worker name：`emergency-exam`
- Production branch：仓库实际生产分支（例如 `main`）
- Root directory：仓库根目录 `/`
- Build command：留空（当前项目是已构建好的纯静态 HTML/CSS/JS）
- Deploy command：`npx wrangler deploy`

仓库根目录必须包含 `wrangler.toml`、`package.json`、`src/index.js` 和 `public/`。

## 4. API 路由

- `POST /api/exam/start`
- `POST /api/exam/submit`
- `POST /api/admin/login`
- `GET /api/admin/stats`
- `GET /api/admin/results?page=1&size=50&keyword=`
- `GET /api/admin/export`

Worker 入口将请求分发给原 Pages Functions 的 `onRequestPost` / `onRequestGet`，保留原业务代码。未知 API 返回 JSON 404；已知路径使用错误方法时返回 405 和 Allow 响应头。

## 5. 部署后验证

- `https://emergency-exam.huangyiw8.workers.dev/`：考生页面
- `https://emergency-exam.huangyiw8.workers.dev/admin.html`：管理员页面
- `POST /api/exam/start`：考生开始考试
- `POST /api/exam/submit`：提交答卷

`/api/exam/start` 的 POST 请求体示例：

```json
{"name":"测试考生","phone":"13800138000"}
```

不要用浏览器地址栏直接打开 POST 接口；地址栏只能发 GET。应从考试页面提交，或用 Postman / curl 发 POST JSON。

## 6. 注意事项

- 原有 Pages 项目和其 D1 数据暂时不要删除。先验证 Worker 全部功能正常，再决定是否下线 Pages。
- Pages 项目的环境变量和 Worker Secrets 是两套配置，必须在 Worker 重新设置。
- `public/_routes.json` 是 Pages Functions 的路由配置文件，对 Worker 路由分发不再起作用；保留该文件不影响部署。
- `source-data/` 不在 `public/` 中，不会作为静态资源公开。
