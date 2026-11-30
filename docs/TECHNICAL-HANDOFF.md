# pku-vue 技术交接与解压启动说明

交付版本：V1.0  
交付日期：2026-11-30  
项目类型：移动端微信 H5 + 院方工作台（Vue 3 前端）

## 1. 交付边界

本压缩包包含完整前端源码、演示数据、Mock API、自动化测试、构建配置和技术文档。

**不包含：**

- Java / Spring Boot 后端源码与数据库迁移。
- 真实短信、邮件网关。
- 对象存储、病毒扫描与生产监控配置。
- 生产账号、生产密钥、生产素材授权文件。

仓库中的 `mock-server` 仅用于前后端联调，不能作为生产服务部署。
正式生产接管要求见 [PRODUCTION-READINESS.md](./PRODUCTION-READINESS.md)。

## 2. 目录说明

```text
pku-vue/
  src/                  Vue 页面、组件、Pinia store、请求层与演示数据
  public/               医院、专家、主题、海报等静态素材
  mock-server/          零依赖 Mock API，按接口契约实现
  tests/                单元测试与 Playwright 冒烟测试
  docs/                 接口契约、后端接入、生产就绪与交接说明
  .env.example          演示 / 本地联调环境模板
  .env.production.example 生产构建环境模板
  .nvmrc                推荐 Node.js 版本
```

## 3. 环境要求

- Node.js：推荐 `22.x`，最低满足 Vite 7 要求，即 `20.19+` 或 `22.12+`。
- npm：建议 `10+`，以 `package-lock.json` 为准。
- 浏览器：微信内置浏览器、Android Chrome、iOS Safari、桌面 Chrome / Safari。

使用 nvm 的机器：

```bash
nvm use
```

没有 nvm 时，请先确认：

```bash
node -v
npm -v
```

## 4. 第一次启动

macOS / Linux：

```bash
cd pku-vue
npm ci
npm run dev
```

Windows PowerShell：

```powershell
cd pku-vue
npm ci
npm run dev
```

Vite 会输出本地访问地址。默认演示模式使用浏览器本地数据，不需要启动后端。

演示账号：

- 机构端手机号：`13800000001`
- 机构端验证码：`888888`
- 超级管理员：`admin / pkuih2026`
- 医院运营：`pkuih / pkuih2026`

这些账号只用于本地演示，正式环境不得保留固定验证码或默认密码。

## 5. 前后端联调

终端 1，启动 Mock API：

```bash
npm run mock
```

终端 2，以 API 模式启动前端：

```bash
VITE_API_MODE=api \
VITE_API_BASE_URL=http://localhost:4188/api/v1 \
npm run dev
```

Windows PowerShell：

```powershell
$env:VITE_API_MODE="api"
$env:VITE_API_BASE_URL="http://localhost:4188/api/v1"
npm run dev
```

联调页面、路由、样式无需改动；后端按 [API-CONTRACT.md](./API-CONTRACT.md)
实现接口即可。接口编排与 DTO 归一化位于 `src/repositories/remote.js`。

## 6. 生产环境配置

复制生产模板：

macOS / Linux：

```bash
cp .env.production.example .env.production
```

Windows PowerShell：

```powershell
Copy-Item .env.production.example .env.production
```

按实际环境修改：

```bash
VITE_API_MODE=api
VITE_API_BASE_URL=/api/v1
VITE_BASE_PATH=/
VITE_AUTH_MODE=cookie
VITE_API_TIMEOUT_MS=15000
VITE_CLIENT_VERSION=20261130-1
VITE_AMAP_KEY=你的高德Web服务Key
```

配置说明：

| 变量 | 说明 |
| --- | --- |
| `VITE_API_MODE` | 生产必须为 `api`；`demo` 只用于演示 |
| `VITE_API_BASE_URL` | Spring Boot 网关地址，同域部署推荐 `/api/v1` |
| `VITE_BASE_PATH` | 静态站点根路径；域名根目录用 `/`，子目录必须与反向代理路径一致 |
| `VITE_AUTH_MODE` | 推荐 `cookie`；使用 HttpOnly 会话，不把长期令牌写入 localStorage |
| `VITE_AMAP_KEY` | 医院地址转经纬度的 Web 服务 Key，可留空但距离推荐会退化 |
| `VITE_CLIENT_VERSION` | 构建标识，会进入请求头，便于日志排查 |

不要提交 `.env.production`、高德 Key、短信密钥、数据库口令或任何生产账号。

## 7. 生产构建

```bash
npm ci
npm test
npm run build
```

构建产物位于 `dist/`。将 `dist/` 静态发布到 HTTPS 站点；H5 与 API 建议同域：

```text
https://health.example.com/       -> dist/
https://health.example.com/api/v1 -> Spring Boot
```

Nginx 反向代理示例：

```nginx
server {
    listen 443 ssl;
    server_name health.example.com;

    root /srv/pku-vue/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://spring-boot:8080/api/;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

项目使用 Hash 路由，静态服务器刷新业务页面不会产生 404；`try_files` 仍建议保留，
便于未来切换路由模式。

## 8. 测试与交付验收

```bash
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

一键校验：

```bash
npm run verify
```

交付前至少通过：

- 单元测试全部通过。
- Vite 生产构建通过。
- API 模式登录、专家、号源、预约主链路与 Mock API 联通。
- 微信 iOS / Android 真机打开、返回、滚动恢复、弹层关闭正常。
- 生产包不显示演示账号、固定验证码与演示入口。

## 9. 生产接管提醒

本包是生产前端基线，不是完整可运营系统。正式上线前必须完成后端、数据库、
真实登录、权限隔离、附件存储、监控与备份。P0 阻断项和验收清单见
[PRODUCTION-READINESS.md](./PRODUCTION-READINESS.md)。

若后端接口字段与契约存在差异，优先在 `src/repositories/remote.js` 或
`src/services/mappers.js` 做一层适配，不要把接口细节散落到页面组件中。
