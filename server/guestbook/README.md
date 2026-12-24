# 星绒社区官网留言板后端（Node.js + FurID OIDC）

零第三方 npm 依赖，只用 Node 内置模块（`node:http`、`node:sqlite`、`node:crypto`、原生 `fetch`）。对接 FurID（OAuth 2.1 + OIDC 1.0，Authorization Code + PKCE S256）。

## 环境要求

- Node.js **>= 22.12.0**（用到内置 `node:sqlite`；本地开发验证于 v26.5.0）
- 一个已在 FurID 注册的客户端（Client ID / Secret）
- 生产环境建议 API 部署在与官网同站（同 eTLD+1）的子域名下，例如 `boardapi.fuzstar.org` 对应官网 `https://fuzstar.org`。这样 `SameSite=Lax` 的 `HttpOnly` 会话 Cookie 在跨子域请求中不会被浏览器当作第三方 Cookie 拦截。

## 本地运行

1. 复制 `.env.example` 为 `.env`，按需填写变量（Node 22 支持 `--env-file=.env` 自动加载）。
2. 启动：

```bash
node --env-file=.env src/index.mjs
# 或者手动 export 环境变量后：
npm start
```

3. 跑测试（自带内存模拟 FurID，不依赖外部 Postgres/Redis）：

```bash
npm test
```

## 全部配置项

所有域名、端点、密钥均来自环境变量，代码中没有写死任何线上域名。完整列表与默认值见 `.env.example`。重点说明：

| 变量 | 说明 |
|---|---|
| `OIDC_ISSUER` | FurID 签发者地址，**必须与 FurID 后端的 `FURID_ISSUER` 环境变量完全一致**（否则 `id_token` 的 `iss` 校验会失败） |
| `OIDC_CLIENT_ID` | FurID 分配的 Client ID（形如 `fur_xxxx`） |
| `OIDC_CLIENT_SECRET` | 机密客户端（`CONFIDENTIAL`）填 `fursec_xxx`；公共客户端（`PUBLIC`）留空走纯 PKCE |
| `OIDC_TOKEN_AUTH_METHOD` | 默认 `auto`（有 secret 用 `client_secret_basic`，无 secret 用 `none`），可手动改为 `client_secret_post` |
| `OIDC_REDIRECT_URI` | 登录回调完整 URL，必须与 FurID 应用登记的回调地址**逐字一致** |
| `OIDC_AUTHORIZE_URL` / `OIDC_TOKEN_URL` / `OIDC_USERINFO_URL` / `OIDC_JWKS_URL` | 可选覆盖项；默认通过 `${OIDC_ISSUER}/.well-known/openid-configuration` 自动发现 |
| `OIDC_SCOPES` | 默认 `openid profile`（`profile` 才会返回昵称 `nickname`、头像 `picture` 等资料） |
| `SITE_FRONTEND_URL` | 官网地址，登录成功后的回跳目标前缀，默认同源可信 Origin |
| `SITE_ORIGINS` | 额外允许的浏览器 Origin（逗号分隔，精确匹配，不支持 `*`） |
| `RETURN_PATH` | 默认登录后跳回的前端相对路径（默认 `/guestbook`） |
| `ADMIN_TOKEN` | 管理接口的 `Authorization: Bearer` 凭证（令牌模式） |
| `ADMIN_USER_SUBS` | 拥有网页管理权限的 FurID 用户 `sub` 列表（逗号分隔），登录 FurID 后凭会话 Cookie 直接调用管理接口；与 `ADMIN_TOKEN` 至少配一项，否则管理接口关闭（503） |
| `TRUST_PROXY` | `false`（默认，不信代理头）/ `true`（读 `X-Forwarded-For`）/ `cloudflare`（读 `CF-Connecting-IP`） |
| `POST_COOLDOWN_SECONDS` / `POST_DAILY_LIMIT` / `MSG_MAX_LEN` / `ALLOW_URLS` / `BLOCKED_WORDS` | 限流与内容限制参数 |

## 在 FurID 创建应用时的注意事项

- 推荐用 **`CONFIDENTIAL` 机密客户端**（后端持有 `client_secret`，授权码换 token 多一层凭证保护），支持 `PUBLIC`。
- 登记的回调地址必须与 `OIDC_REDIRECT_URI` 完全一致，不能带通配符。
- Scopes 勾选 `openid` 和 `profile`（不需要 `email`，本后端不采集邮箱）。
- **避开两个沙盒/权限陷阱**（源码 `StrictOAuth21AuthorizationValidator` 中强制拦截）：
  - 应用状态必须是 **`APPROVED`**。如果 FurID 站点开启了「应用需审核」（`client_registration_mode=REVIEW_REQUIRED`），普通开发者创建的应用初始状态是 `SANDBOX` 或 `PENDING_REVIEW`，此时只有开发者本人和管理员能登录，群友登录会报 `unauthorized_client`。需要管理员在审核通过后使用，或直接用管理员账号创建应用。
  - 应用准入策略（`accessPolicy`）必须是 **`ALL`**，不能是 `ADMIN_ONLY` 或限制了特定邮箱后缀的 `EMAIL_DOMAIN`。
- 非官方认证应用默认开启授权同意页（`requireAuthorizationConsent`），用户首次登录会点一次「同意授权」，属于正常行为。

## 接口一览

### 公开接口（读取不需要登录）

- `GET /api/health` → `{ ok: true }`
- `GET /api/messages?page=1&limit=20` → `{ page, limit, total, pages, messages: [{ id, nickname, avatar, content, createdAt }] }`
  - 只返回 `status = 'visible'` 的留言；不返回用户 `sub`、IP 等敏感信息。
- `OPTIONS` 预检：仅放行白名单 Origin。

### 登录与会话（Cookie）

- `GET /auth/login?return_to=/guestbook` → 302 跳转到 FurID 授权页（携带 PKCE S256 challenge）。`return_to` 只接受站内相对路径（防开放重定向）。
- `GET /auth/callback` → 校验 state + HttpOnly state Cookie → 服务端换 token → JWKS 验签 RS256 `id_token` → 拉 `/userinfo` → 创建本地会话并种 Cookie → 302 跳回前端 `${SITE_FRONTEND_URL}${return_to}`。
  - 失败时跳回 `${SITE_FRONTEND_URL}${RETURN_PATH}?login_error=xxx`，前端可据此提示「登录失败，请重试」。
- `GET /api/auth/me`（带 Cookie） → `{ authenticated: true, user: { sub, username, nickname, avatar }, muted }` 或 `{ authenticated: false }`。
- `POST /auth/logout` 或 `POST /api/auth/logout` → 注销当前会话并清 Cookie。

前端请求示例（必须带 `credentials: 'include'`）：

```js
const API = 'https://boardapi.fuzstar.org' // 按实际部署域名配置

// 跳转登录
location.href = `${API}/auth/login?return_to=/guestbook`

// 查询登录态
const me = await fetch(`${API}/api/auth/me`, { credentials: 'include' }).then((r) => r.json())

// 发留言（website 是蜜罐字段，正常表单留空即可）
await fetch(`${API}/api/messages`, {
  method: 'POST',
  credentials: 'include',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ content: text, website: '' }),
})

// 删除自己的留言
await fetch(`${API}/api/messages/${id}`, { method: 'DELETE', credentials: 'include' })
```

> **前端安全红线**：留言是用户输入的纯文本，渲染时直接放在 JSX 文本节点里让 React 自动转义，**绝对不要**用 `dangerouslySetInnerHTML`。后端故意保留 `<b>` 等字符原样存储（避免双重转义显示成乱码实体），安全性依赖前端不解析 HTML 来保证。

### 管理接口与网页管理台

鉴权二选一：
1. **令牌**：请求头 `Authorization: Bearer ${ADMIN_TOKEN}`（适合 curl / 临时授权）。
2. **FurID 管理员会话**：当前登录会话的 `user_sub` 在 `ADMIN_USER_SUBS` 中即可，浏览器请求自动携带 `HttpOnly` Cookie（受 Origin 白名单 + SameSite=Lax CSRF 防护）。`/api/auth/me` 对管理员返回 `isAdmin: true`。

网页管理台：官网路由 `/admin/guestbook`（带 `noindex, nofollow` 且不在 sitemap/搜索索引中，直连访问即可）。页面 API 地址优先读构建变量 `VITE_GUESTBOOK_API`，也可在页面内填写；令牌模式下 token 仅保存在 `sessionStorage`（关闭标签页即失效）。

- `GET /api/admin/messages?status=all|visible|hidden&q=关键词&page=1&limit=50`（`q` 匹配昵称/正文/userSub；返回 `pages`/`total`，额外字段含 `userSub`、`status`、`ipHash`）
- `PATCH /api/admin/messages/:id`  body：`{ "status": "hidden" }` 或 `{ "status": "visible" }`
- `DELETE /api/admin/messages/:id`（彻底删除）
- `GET /api/admin/mutes` → `{ mutes: [{ userSub, reason, createdAt }] }`
- `POST /api/admin/mutes`  body：`{ "userSub": "用户sub", "reason": "原因" }`（只禁言留言区，不影响 FurID 账号）
- `DELETE /api/admin/mutes/:userSub`

## 本机已生成的线上配置速查（boardapi.fuzstar.org + id.fuzstar.org）

已按你的选择生成以下文件（`.env` 已入 `.gitignore` 且权限设为 600，不会进仓库）：

- `server/guestbook/.env`：完整生产配置（含用 `crypto.randomBytes` 生成的 `OIDC_CLIENT_SECRET`、`ADMIN_TOKEN`、`IP_HASH_SECRET`）。参数：`OIDC_ISSUER=https://id.fuzstar.org`、`OIDC_CLIENT_ID=guestbook-web`、`OIDC_TOKEN_AUTH_METHOD=client_secret_basic`、`OIDC_REDIRECT_URI=https://boardapi.fuzstar.org/auth/callback`、`SITE_FRONTEND_URL=https://fuzstar.org`、`TRUST_PROXY=cloudflare`。
- `server/guestbook/deploy/register-oidc-client.sh`：向 IdP 注册 `CONFIDENTIAL` 客户端（自动读取上级 `.env`，保证 client_id/secret 一致）。
- `server/guestbook/deploy/nginx-boardapi.conf.example` 与 `fz-guestbook.service.example`：Nginx 反代与 systemd 配置示例。

上线顺序：

1. **注册客户端**（需 IdP 具有 ADMIN 角色的访问令牌）：
   `cd server/guestbook/deploy && ADMIN_ACCESS_TOKEN="你的管理员token" bash ./register-oidc-client.sh`
   返回成功即完成注册（`client_id=guestbook-web`，回调已精确登记）。
2. **Cloudflare DNS 与 SSL**：给 `boardapi.fuzstar.org` 加 A 记录指向 VPS 并开启橙色云代理；SSL/TLS 模式设为 **Full (strict)**。
3. **VPS 部署**：把 `server/guestbook` 上传到 `/opt/fz-guestbook`（Node ≥ 22.12），确认 `/opt/fz-guestbook/.env` 存在且 `chmod 600`；按 `deploy/` 下模板配置 systemd 与 Nginx，重载服务。验证 `curl https://boardapi.fuzstar.org/api/health` 返回 `{"ok":true}`。
4. **Cloudflare Pages**：在 Pages 项目「设置 → 环境变量」加 `VITE_GUESTBOOK_API=https://boardapi.fuzstar.org` 并重新部署前端。
5. **进管理台**：打开 `https://fuzstar.org/admin/guestbook`（或先在页内填 API 地址）。用 `.env` 里的 `ADMIN_TOKEN` 令牌解锁；也可以在解锁后点页面上的 FurID 登录拿到自己的 `sub`，填进服务器 `.env` 的 `ADMIN_USER_SUBS` 并 `sudo systemctl restart fz-guestbook`，之后就能直接用 FurID 账号免令牌直通。

## 部署参考（VPS + systemd + Nginx）

systemd 服务 `/etc/systemd/system/fz-guestbook.service`：

```ini
[Unit]
Description=FuzzStar Guestbook API
After=network.target

[Service]
WorkingDirectory=/opt/fz-guestbook
EnvironmentFile=/opt/fz-guestbook/.env
ExecStart=/usr/bin/node /opt/fz-guestbook/src/index.mjs
Restart=on-failure
RestartSec=3
# 建议用非 root 用户运行，并保证该用户对 /opt/fz-guestbook/data 有读写权限
User=www-data

[Install]
WantedBy=multi-user.target
```

Nginx 反代示例（`boardapi.fuzstar.org` 为示例域名，按实际替换）：

```nginx
server {
    listen 443 ssl http2;
    server_name boardapi.fuzstar.org;

    # ssl_certificate / ssl_certificate_key 按证书配置填写；若由 Cloudflare 代理开启 Full (strict) 模式

    location / {
        proxy_pass http://127.0.0.1:8787;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        client_max_body_size 32k;
    }
}
```

若前面套了 Cloudflare，记得：
1. `.env` 中 `TRUST_PROXY=cloudflare`（后端取 `CF-Connecting-IP` 做 IP 哈希限流）。
2. Cloudflare SSL/TLS 模式设为 **Full (strict)**。
3. 如只想让请求经 Cloudflare 进来，可在 Cloudflare 防火墙限制直连源站 IP。

## 边界与已知取舍

- 会话存在 SQLite `sessions` 表里，支持服务重启不掉线；FurID 的 access token（15 分钟）仅在登录回调时验证一次身份用，之后靠本地会话独立工作（默认 7 天，`SESSION_TTL_SECONDS` 可调）。
- 未接 FurID 的 Back-Channel Logout（用户在 FurID 主动「退出所有设备」时不会实时同步注销留言板本地 Cookie），需要时可在后端补 `/auth/backchannel-logout` 端点。
- 单实例内存限流 + SQLite 单文件存储，定位是社区轻量留言板（数百～数万条量级），不是高并发论坛。
- 数据备份：直接复制 `DB_PATH` 对应的 `.db` 文件（建议停机或用 SQLite `.backup` 命令保证一致性）。
