# 应急常识在线考试系统（Cloudflare Pages + Functions + D1）

纯 HTML/CSS/JavaScript 考生端和管理员端。题库来源为《应急考试100题.docx》，共100道单选题，按原Word参考答案表录入；每次随机抽50题，每题1分。

## 目录

- `public/index.html`：考生考试页面
- `public/admin.html`：管理员后台
- `public/assets/`：样式和前端逻辑
- `functions/api/`：Pages Functions 后端接口
- `functions/_lib/`：HTTP及管理员令牌工具
- `migrations/0001_init.sql`：D1建表
- `migrations/0002_seed_questions.sql`：100道题目及答案初始化
- `source-data/questions-source.json`：人工复核用题库源数据（含答案，不会部署到网站公开目录）

## 一、部署前准备

1. 在 Cloudflare 控制台打开 **Workers & Pages → D1 SQL Database**，创建数据库，名称建议 `emergency-exam-db`。
2. 记录数据库 ID。
3. 将本项目中的 `functions/` 放在现有 Pages 项目根目录，将 `public/` 中的网页文件合并到现有 Pages 构建输出目录。`migrations/`、`source-data/` 和 README 只保留在源码仓库，不要复制到公开静态目录。不要覆盖原有网站中其他无关页面或资源；如果原项目已有 `functions/`、`_routes.json` 或 `wrangler.toml`，请合并路由和配置，不要直接覆盖。
4. 将 `wrangler.toml` 中的 `database_id` 替换成实际 D1 数据库 ID；`name` 改成现有 Pages 项目的名称。若使用控制台绑定 D1，也可在 Pages 项目 **Settings → Bindings → Add → D1 database** 中绑定，变量名必须是 `DB`，然后重新部署。

## 二、初始化D1数据库

在项目根目录安装Wrangler并登录：

```bash
npm install -g wrangler
wrangler login
```

创建数据库（若已经创建则跳过）：

```bash
wrangler d1 create emergency-exam-db
```

替换配置中的 `database_id` 后，依次执行两份SQL：

```bash
wrangler d1 execute emergency-exam-db --remote --file=./migrations/0001_init.sql
wrangler d1 execute emergency-exam-db --remote --file=./migrations/0002_seed_questions.sql
```

初始化后，D1的 `questions` 表应有100条记录。

## 三、配置管理员密码和签名密钥

不要把管理员密码写进 HTML、JS、SQL 或 Git 仓库。执行：

```bash
wrangler pages secret put ADMIN_PASSWORD --project-name 你的Pages项目名称
wrangler pages secret put JWT_SECRET --project-name 你的Pages项目名称
```

分别输入：

- `ADMIN_PASSWORD`：你自己设置的后台登录密码，建议使用足够长的随机密码。
- `JWT_SECRET`：至少32字节的随机高强度字符串，不要与管理员密码相同。

如果不使用Wrangler，可在 Cloudflare Pages 项目 **Settings → Variables and Secrets** 中添加加密 Secret，名称必须完全一致。生产环境必须配置；如启用 Preview 部署，也要为 Preview 环境单独配置。

## 四、部署到现有Pages项目

**推荐Git集成部署：** 将 `functions/` 放在项目根目录，将 `public/` 作为 Pages 构建输出目录（或把其中内容合并到你现有的输出目录），提交并推送，触发Pages部署。确保 Pages 的构建输出目录包含 `index.html`、`admin.html`、`assets/` 和 `_routes.json`；本示例的 Wrangler 配置使用 `public/` 作为输出目录。

**Wrangler部署：** 在项目根目录执行：

```bash
wrangler pages deploy public --project-name 你的Pages项目名称
```

如果你的现有项目使用了其他输出目录（例如 `dist`），应将 `public/` 内的网页文件合并到实际输出目录，并把 `wrangler.toml` 的 `pages_build_output_dir` 改成该目录；`functions/` 仍放在项目根目录。不要将 `migrations/` 或 `source-data/` 放进公开输出目录，因为其中包含正确答案。

部署后：

- 考生入口：`https://你的域名/`
- 管理员入口：`https://你的域名/admin.html`

## 五、功能与规则

- 每次开始考试时，服务端随机抽取50道不重复题目；同一份试卷顺序随机。
- 正确答案只在D1中，开始考试接口只返回题干和选项。
- 服务端提交接口按试卷ID判分；每题1分，满分50分，未答按0分。
- 成绩写入 `exam_sessions`，包括姓名、手机号、分数、答对/答错/未答、开始时间和提交时间。
- 管理员可按姓名或手机号搜索、查看统计、分页浏览，并导出全部记录为Excel `.xlsx`。
- 管理员登录令牌有效期8小时，存放在当前页面内存中；关闭或刷新页面后需重新登录。
- 及格率暂按30分（含）计算；如需其他及格线，请调整 `functions/api/admin/stats.js` 中的 `score >= 30`。

## 六、重要安全说明

1. 本系统没有将答案发送到考生浏览器，但网页考试无法阻止考生使用其他设备查资料；它适用于一般线上知识测验，不等同于具备监考能力的考试平台。
2. 姓名和手机号属于个人信息。请限制D1和Cloudflare账号访问权限，只授权必要管理员，并按单位制度确定保存期限。管理员表格默认掩码展示手机号，导出Excel包含完整手机号。
3. 当前版本未配置短信验证码、实名核验、设备/IP限制、反作弊监考或管理员多用户权限。如有较高安全要求，建议增加Cloudflare Turnstile、人机验证、登录限流和审计日志。
4. 管理员密码请定期更换。`JWT_SECRET` 更换后，旧令牌会失效。
5. 请先用测试姓名和测试手机号完成一次考试及导出验证，再正式发布给全体人员。

## 七、接口

- `POST /api/exam/start`：提交姓名、手机号，创建考试并返回50道题。
- `POST /api/exam/submit`：提交考试编号及作答，返回成绩。
- `POST /api/admin/login`：管理员密码登录。
- `GET /api/admin/stats`：成绩统计（需要Bearer令牌）。
- `GET /api/admin/results?page=1&size=50&keyword=`：成绩分页查询（需要Bearer令牌）。
- `GET /api/admin/export`：导出数据接口（需要Bearer令牌）。
