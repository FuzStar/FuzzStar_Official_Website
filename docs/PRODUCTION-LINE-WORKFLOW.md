# FuzzStar Official Website · 产线工序 → 开发流程对照

版本：`1.0.0` · 需求编号：`FSW-2026-12-26-01` · 公开仓库 `FuzzStar/FuzzStar_Official_Website`。

| 产线工序 | 开发侧落地 | 本项目对应文件/命令 |
| --- | --- | --- |
| 喷码注册 | 版本号、需求编号、构建 ID 追踪 | `package.json` version、`src/build-info.ts`、`prerender-meta.mjs` 写入 `data-build` 与 `build-*` meta、控制台水印 |
| SMT | 基础依赖与骨架 | Vite 8 + React 19 + TypeScript 7 + Tailwind 4 + markdown-it，`package-lock.json` 锁定 |
| 手插件 | 定制模块手动集成 | 留言板 Node 原生服务 `server/guestbook/src/*.mjs`（无额外运行时依赖） |
| AOI | 静态扫描、代码审计、Lint | `npm run audit:code`：危险 sink、硬编码凭据、外链 rel、CSP/安全头、危险协议、野生 CORS |
| 锣板 | 模块解耦 | 页面 `src/pages/**`、通用组件 `Bits.tsx`、内容构建 `scripts/build-content.mjs`、OIDC 独立模块 `oidc.mjs` |
| 钩线 | 接口、路由、通信链路 | React Router 路由 + `prerender-meta.mjs` 静态壳；留言板 REST API、OIDC Discovery/PKCE 回调链路 |
| 穿麦拉片 | 隔离边界、权限控制、沙箱 | 留言板严格 Origin 白名单、Cookie HttpOnly/SameSite/Secure、管理员 session/Token 双模式、PKCE + RS256 + issuer/aud/azp 校验；CSP `script-src 'self'` |
| 点胶 | 兜底容错、异常捕获 | API 统一 JSON 错误处理、16KB 请求体上限、OIDC/JWKS 超时与缓存风暴保护、剪贴板/图片/主题脚本异常兜底 |
| 装壳 | 统一入口 | `Prose` 统一 Markdown 渲染（`html:false` + 协议白名单）、`Prerender-meta` 统一 SEO 壳、`send()` 统一安全响应头 |
| 冲压 | 固化配置、锁定参数 | `package.json` 精确版本 / `overrides`、`tsconfig strict`、`_headers` 固化 CSP/HSTS/权限策略、`.npmrc` 官方 registry |
| 合盖 | 全量集成 | `npm run verify`（审计→类型检查→构建→冒烟→回归→老化）与 CI 全流程 |
| 半成品测试 | 冒烟测试 | `npm run smoke` 校验 30+ 预渲染壳、版本水印、安全头、无内联脚本、留言板文本节点渲染；`server/guestbook` 冒烟测试 |
| 超声 | 核心链路绑定、持久化 | SQLite WAL 会话/留言/禁言/状态表、OIDC 会话 Cookie、留言板 API 全部参数化 SQL |
| 镭雕 | 埋点、日志、版本水印 | 构建 meta + 控制台版本水印、留言板操作日志、`X-Robots-Tag` 管理页隔离、Page HTML `data-build` |
| 老化 | 长时间压力测试 | `npm run test:soak`（CI 8 秒、每周 5 分钟 `soak.yml` 32 并发） |
| 二次测试 | 全量回归 + 边界 | `npm run test:regression` 校验 canonical、sitemap 路由、生成内容链接、外链 rel、OIDC/JWT 边界与 XFF 取最右可信跳 |
| 包装 | 打包构建产物 | CI 打包 `release/fuzzstar-official-website-<sha>.tar.gz` 并上传 `dist` 与压缩包 Artifact |

## 本轮安全与质量修复

- **CSP / 安全响应头**：`public/_headers` 新增 `Content-Security-Policy`（`script-src 'self'`、`object-src 'none'`、`frame-ancestors 'none'`）、`X-Frame-Options: DENY`、`X-XSS-Protection: 0`、`Permissions-Policy`、COOP、HSTS；管理台增加 `Cache-Control: no-store`。
- **消除内联主题脚本**：主题初始化抽离为 `/theme-init.js`，使 CSP 无需 `unsafe-inline` 放行脚本。
- **留言板 XFF 伪造绕过**：`server.mjs` 的 `TRUST_PROXY=true` 改为只采用反代追加的最右侧合法 IP，并校验 IP 格式；`CF-Connecting-IP` 同样校验，防伪造头绕过限流与 IP 哈希。
- **留言板响应头**：JSON/预检响应补充 `X-Frame-Options`、`Referrer-Policy: no-referrer`、`CSP: default-src 'none'`。
- **XSS 纵深防御**：Markdown 保持 `html:false` 与协议白名单；`Prose` 锚点解析增加 `try/catch` 与反斜杠拦截；留言板与后台保持纯文本节点渲染并加入回归断言。
- **SVG 动效**：按钮/链接内 Lucide 与自定义内联 SVG 均启用弹性过冲、方向冲刺与琥珀光晕，`prefers-reduced-motion` 下自动关闭。
- **构建追溯**：所有预渲染 HTML 注入 `build-version` / `build-id` / `build-requirement` 与 `data-build`，控制台输出版本水印。
- **产线脚本**：新增静态审计、冒烟、回归、老化脚本与每周老化 workflow，CI 打包上传交付产物。

## 验证命令

```bash
npm ci
npm run audit:code
npm run build
npm run smoke
npm run test:regression
(cd server/guestbook && npm test)
SOAK_MS=8000 npm run test:soak
```
