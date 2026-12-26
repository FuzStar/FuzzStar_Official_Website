import http from 'node:http'
import crypto from 'node:crypto'
import { isIP } from 'node:net'
import { openDatabase } from './db.mjs'
import { createJwksVerifier, exchangeCode, fetchUserInfo, normalizeProfile, pkceChallenge, randomToken, sha256Hex } from './oidc.mjs'

const MAX_BODY_BYTES = 16 * 1024
const MAX_PAGE = 100_000
const MAX_RATE_BUCKETS = 50_000
const URL_RE = /https?:\/\/|www\.|\b[a-z0-9-]+\.(?:com|net|org|xyz|top|vip|cc|icu|cn|io|dev|app|me|gg|tv|co|info|site|online|link|club|shop|store|tech|pro|live|life|fun|space|website|art|design)\b|\b(?:\d{1,3}\.){3}\d{1,3}\b/i

function parseCookies(req) {
  const header = req.headers.cookie || ''
  const out = {}
  for (const part of header.split(';')) {
    const idx = part.indexOf('=')
    if (idx === -1) continue
    const k = part.slice(0, idx).trim()
    const v = part.slice(idx + 1).trim()
    try {
      out[k] = decodeURIComponent(v)
    } catch {
      out[k] = v
    }
  }
  return out
}

function safeEqual(a, b) {
  const ba = Buffer.from(String(a || ''))
  const bb = Buffer.from(String(b || ''))
  if (ba.length !== bb.length) return false
  return crypto.timingSafeEqual(ba, bb)
}

function sanitizeReturnTo(value, fallback) {
  if (typeof value !== 'string') return fallback
  if (!value.startsWith('/') || value.startsWith('//') || value.length > 200) return fallback
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f\\]/.test(value)) return fallback
  return value
}

function codePointLength(str) {
  return Array.from(str).length
}

function normalizeIp(value) {
  const raw = String(value || '').trim()
  if (!raw) return ''
  const bare = raw.startsWith('[') && raw.endsWith(']') ? raw.slice(1, -1) : raw
  const mapped = bare.toLowerCase().startsWith('::ffff:') ? bare.slice(7) : bare
  return isIP(mapped) ? mapped : ''
}

export function createGuestbookServer(config, endpoints, { fetchImpl = fetch } = {}) {
  const db = openDatabase(config.dbPath)
  const verifyIdToken = createJwksVerifier(endpoints.jwksUrl, fetchImpl, { timeoutMs: config.fetchTimeoutMs })
  const buckets = new Map()
  const ipHashSecret = config.ipHashSecret || randomToken(32)

  function hitBucket(key, limit, windowMs) {
    const now = Date.now()
    if (!buckets.has(key) && buckets.size >= MAX_RATE_BUCKETS) {
      for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k)
      if (buckets.size >= MAX_RATE_BUCKETS) return false
    }
    let b = buckets.get(key)
    if (!b || b.resetAt <= now) {
      b = { count: 0, resetAt: now + windowMs }
      buckets.set(key, b)
    }
    b.count += 1
    return b.count <= limit
  }

  const bucketCleaner = setInterval(() => {
    const now = Date.now()
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k)
  }, 5 * 60 * 1000)
  bucketCleaner.unref()

  const dbCleaner = setInterval(() => db.cleanup(), 10 * 60 * 1000)
  dbCleaner.unref()

  function clientIp(req) {
    if (config.trustProxy === 'cloudflare' && typeof req.headers['cf-connecting-ip'] === 'string') {
      const cfIp = normalizeIp(req.headers['cf-connecting-ip'])
      if (cfIp) return cfIp
    }
    if (config.trustProxy === 'true' && typeof req.headers['x-forwarded-for'] === 'string') {
      // 仅信任反代追加的最右侧合法地址，忽略客户端可伪造的最左侧 XFF 值
      const parts = req.headers['x-forwarded-for'].split(',').map((part) => normalizeIp(part)).filter(Boolean)
      if (parts.length > 0) return parts[parts.length - 1]
    }
    return normalizeIp(req.socket.remoteAddress) || 'unknown'
  }

  function ipHash(req) {
    return crypto.createHmac('sha256', ipHashSecret).update(clientIp(req)).digest('hex').slice(0, 32)
  }

  function cookieStr(name, value, maxAge) {
    const parts = [`${name}=${encodeURIComponent(value)}`, 'Path=/', 'HttpOnly', `SameSite=Lax`, `Max-Age=${maxAge}`]
    if (config.cookieSecure) parts.push('Secure')
    if (config.cookieDomain) parts.push(`Domain=${config.cookieDomain}`)
    return parts.join('; ')
  }

  function sessionFromReq(req) {
    const raw = parseCookies(req)[config.cookieName]
    if (!raw || raw.length > 200) return null
    const row = db.getSession.get(sha256Hex(raw))
    if (!row) return null
    if (row.expires_at <= Date.now()) {
      db.deleteSession.run(row.id_hash)
      return null
    }
    return row
  }

  function publicMessage(row) {
    return {
      id: row.id,
      nickname: row.nickname,
      avatar: row.avatar || null,
      content: row.content,
      createdAt: new Date(row.created_at).toISOString(),
    }
  }

  function adminMessage(row) {
    return {
      ...publicMessage(row),
      userSub: row.user_sub,
      status: row.status,
      ipHash: row.ip_hash || null,
    }
  }

  function isOriginAllowed(origin) {
    return config.allowedOrigins.includes(origin)
  }

  function isAdminSession(session) {
    return Boolean(session && Array.isArray(config.adminUserSubs) && config.adminUserSubs.includes(session.user_sub))
  }

  function isAdmin(req) {
    const h = typeof req.headers.authorization === 'string' ? req.headers.authorization : ''
    if (config.adminToken && h.startsWith('Bearer ') && safeEqual(h.slice(7), config.adminToken)) return true
    return isAdminSession(sessionFromReq(req))
  }

  async function readJsonBody(req) {
    const type = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase()
    if (type !== 'application/json') {
      const err = new Error('请求体必须是 application/json')
      err.status = 415
      throw err
    }
    const chunks = []
    let size = 0
    for await (const chunk of req) {
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        const err = new Error('请求体过大')
        err.status = 413
        throw err
      }
      chunks.push(chunk)
    }
    try {
      const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('not object')
      return parsed
    } catch {
      const err = new Error('JSON 解析失败')
      err.status = 400
      throw err
    }
  }

  const server = http.createServer(async (req, res) => {
    const origin = typeof req.headers.origin === 'string' ? req.headers.origin : ''
    const cors = {}
    if (origin && isOriginAllowed(origin)) {
      cors['Access-Control-Allow-Origin'] = origin
      cors['Access-Control-Allow-Credentials'] = 'true'
      cors.Vary = 'Origin'
    }

    const send = (status, data, extra = {}) => {
      if (res.writableEnded) return
      res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'no-referrer',
        "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
        'Cache-Control': 'no-store',
        ...cors,
        ...extra,
      })
      res.end(JSON.stringify(data))
    }

    try {
      const url = new URL(req.url || '/', 'http://localhost')
      const path = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : url.pathname

      if (req.method === 'OPTIONS') {
        if (origin && !isOriginAllowed(origin)) return send(403, { error: 'Origin 不被允许' })
        res.writeHead(204, {
          ...cors,
          'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
          'Access-Control-Max-Age': '600',
          'X-Content-Type-Options': 'nosniff',
          'X-Frame-Options': 'DENY',
          'Referrer-Policy': 'no-referrer',
          'Cache-Control': 'no-store',
        })
        return res.end()
      }

      // 浏览器跨站变更请求强制校验 Origin（命令行/curl 不带 Origin 时交由 Cookie SameSite 与 Token 鉴权防护）
      if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
        if (origin && !isOriginAllowed(origin)) return send(403, { error: '请求来源不被允许' })
      }

      if (path === '/api/health' && req.method === 'GET') {
        return send(200, { ok: true })
      }

      if (path === '/api/auth/me' && req.method === 'GET') {
        const session = sessionFromReq(req)
        if (!session) return send(200, { authenticated: false, isAdmin: false })
        const muted = Boolean(db.getMute.get(session.user_sub))
        return send(200, {
          authenticated: true,
          user: {
            sub: session.user_sub,
            username: session.username,
            nickname: session.nickname,
            avatar: session.avatar || null,
          },
          muted,
          isAdmin: isAdminSession(session),
        })
      }

      if (path === '/auth/login' && req.method === 'GET') {
        if (!hitBucket(`login:${ipHash(req)}`, 20, 60_000)) {
          return send(429, { error: '请求过于频繁，请稍后再试' })
        }
        const returnTo = sanitizeReturnTo(url.searchParams.get('return_to'), config.defaultReturnPath)
        const state = randomToken(32)
        const codeVerifier = randomToken(48)
        db.insertState.run(state, codeVerifier, returnTo, Date.now())

        const authUrl = new URL(endpoints.authorizeUrl)
        authUrl.searchParams.set('response_type', 'code')
        authUrl.searchParams.set('client_id', config.clientId)
        authUrl.searchParams.set('redirect_uri', config.redirectUri)
        authUrl.searchParams.set('scope', config.scopes)
        authUrl.searchParams.set('state', state)
        authUrl.searchParams.set('code_challenge', pkceChallenge(codeVerifier))
        authUrl.searchParams.set('code_challenge_method', 'S256')

        res.writeHead(302, {
          Location: authUrl.toString(),
          'Set-Cookie': cookieStr(config.stateCookieName, state, 300),
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        })
        return res.end()
      }

      if (path === '/auth/callback' && req.method === 'GET') {
        const fallbackTarget = `${config.siteFrontendUrl}${config.defaultReturnPath}`
        const failRedirect = (code) => {
          res.writeHead(302, {
            Location: `${fallbackTarget}?login_error=${encodeURIComponent(code)}`,
            'Set-Cookie': cookieStr(config.stateCookieName, '', 0),
            'Cache-Control': 'no-store',
          })
          return res.end()
        }

        if (!hitBucket(`callback:${ipHash(req)}`, 20, 60_000)) {
          return send(429, { error: '回调请求过于频繁' })
        }

        const oauthError = url.searchParams.get('error')
        if (oauthError) return failRedirect('oauth_denied')

        const code = url.searchParams.get('code') || ''
        const state = url.searchParams.get('state') || ''
        const cookieState = parseCookies(req)[config.stateCookieName] || ''

        const row = state ? db.getState.get(state) : null
        if (row) db.deleteState.run(state) // 无论成功与否一次性消费，防重放

        if (!row || !state || !cookieState || !safeEqual(state, cookieState)) {
          return failRedirect('invalid_state')
        }
        if (Date.now() - row.created_at > 5 * 60 * 1000 || !code) {
          return failRedirect('expired_state')
        }

        try {
          const tokens = await exchangeCode(config, endpoints, code, row.code_verifier, fetchImpl)
          const idClaims = await verifyIdToken(tokens.id_token, {
            issuer: endpoints.issuer,
            clientId: config.clientId,
          })
          let userInfo = {}
          try {
            const rawUserInfo = await fetchUserInfo(endpoints, tokens.access_token, config.fetchTimeoutMs, fetchImpl)
            if (rawUserInfo && typeof rawUserInfo === 'object' && !Array.isArray(rawUserInfo)) userInfo = rawUserInfo
          } catch {
            // userinfo 暂不可用时回退使用已验签的 id_token claims
          }
          // 防止 userinfo 响应被替换成另一个主体，造成账号混淆/会话接管
          if (userInfo.sub !== undefined && userInfo.sub !== idClaims.sub) {
            throw new Error('userinfo sub 与 id_token sub 不一致')
          }
          const profile = normalizeProfile({ ...idClaims, ...userInfo, sub: idClaims.sub }, endpoints.issuer)

          const sessionToken = randomToken(32)
          const now = Date.now()
          db.insertSession.run(
            sha256Hex(sessionToken),
            profile.sub,
            profile.username,
            profile.nickname,
            profile.avatar,
            now,
            now + config.sessionTtlSec * 1000,
          )

          const headers = { Location: `${config.siteFrontendUrl}${row.return_to}`, 'Cache-Control': 'no-store' }
          res.setHeader('Set-Cookie', [
            cookieStr(config.cookieName, sessionToken, config.sessionTtlSec),
            cookieStr(config.stateCookieName, '', 0),
          ])
          res.writeHead(302, headers)
          return res.end()
        } catch (err) {
          console.error('[auth] OIDC 登录回调失败：', err.message)
          return failRedirect('auth_failed')
        }
      }

      if ((path === '/auth/logout' || path === '/api/auth/logout') && req.method === 'POST') {
        const raw = parseCookies(req)[config.cookieName]
        if (raw) db.deleteSession.run(sha256Hex(raw))
        return send(200, { ok: true }, { 'Set-Cookie': cookieStr(config.cookieName, '', 0) })
      }

      if (path === '/api/messages' && req.method === 'GET') {
        if (!hitBucket(`read:${ipHash(req)}`, config.readRatePerMin, 60_000)) {
          return send(429, { error: '刷新太频繁，请稍后再看' })
        }
        const page = Math.min(MAX_PAGE, Math.max(1, Number.parseInt(url.searchParams.get('page') || '1', 10) || 1))
        const limit = Math.min(50, Math.max(1, Number.parseInt(url.searchParams.get('limit') || '20', 10) || 20))
        const total = Number(db.publicCount.get().c)
        const rows = db.publicMessages.all(limit, (page - 1) * limit)
        const viewer = sessionFromReq(req)
        return send(200, {
          page,
          limit,
          total,
          pages: Math.max(1, Math.ceil(total / limit)),
          messages: rows.map((row) => ({
            ...publicMessage(row),
            isMine: Boolean(viewer && viewer.user_sub === row.user_sub),
          })),
        })
      }

      if (path === '/api/messages' && req.method === 'POST') {
        const session = sessionFromReq(req)
        if (!session) return send(401, { error: '请先登录后再留言' })
        if (db.getMute.get(session.user_sub)) {
          return send(403, { error: '你已被留言区禁言，如有疑问请联系管理组', code: 'MUTED' })
        }

        const body = await readJsonBody(req)

        // 蜜罐字段：真人表单不可见，机器人填了就直接假成功丢弃
        if (typeof body.website === 'string' && body.website.trim() !== '') {
          return send(200, { ok: true })
        }

        const now = Date.now()
        if (config.postCooldownSec > 0) {
          const last = db.lastUserMessageAt.get(session.user_sub)
          if (last && now - Number(last.created_at) < config.postCooldownSec * 1000) {
            const waitSec = Math.ceil((config.postCooldownSec * 1000 - (now - Number(last.created_at))) / 1000)
            res.setHeader('Retry-After', String(waitSec))
            return send(429, { error: `发得太快了，请 ${waitSec} 秒后再试`, retryAfter: waitSec })
          }
        }
        const todayCount = Number(db.userCountSince.get(session.user_sub, now - 24 * 3600 * 1000).c)
        if (todayCount >= config.postDailyLimit) {
          return send(429, { error: '今日留言次数已达上限，明天再来吧' })
        }

        if (typeof body.content !== 'string') return send(400, { error: '请填写留言内容' })
        const content = body.content.replace(/\r\n/g, '\n').trim()
        const len = codePointLength(content)
        if (len < config.msgMinLen) return send(400, { error: '留言内容不能为空' })
        if (len > config.msgMaxLen) return send(400, { error: `留言最多 ${config.msgMaxLen} 个字（当前 ${len} 字）` })
        if (!config.allowUrls && URL_RE.test(content)) {
          return send(400, { error: '为保护社区安全，留言中暂不支持包含链接或网址' })
        }
        const lower = content.toLowerCase()
        if (config.blockedWords.some((w) => lower.includes(w))) {
          return send(400, { error: '留言包含不适合公开展示的词句，请修改后重试' })
        }

        const info = db.insertMessage.run(
          session.user_sub,
          session.nickname,
          session.avatar,
          content,
          'visible',
          ipHash(req),
          now,
        )
        const created = db.getMessage.get(Number(info.lastInsertRowid))
        return send(201, { ok: true, message: { ...publicMessage(created), isMine: true } })
      }

      const selfDeleteMatch = path.match(/^\/api\/messages\/(\d+)$/)
      if (selfDeleteMatch && req.method === 'DELETE') {
        const session = sessionFromReq(req)
        if (!session) return send(401, { error: '请先登录' })
        const id = Number(selfDeleteMatch[1])
        const row = db.getMessage.get(id)
        if (!row) return send(404, { error: '留言不存在' })
        if (row.user_sub !== session.user_sub) return send(403, { error: '只能删除自己的留言' })
        db.deleteMessage.run(id)
        return send(200, { ok: true })
      }

      if (path.startsWith('/api/admin/')) {
        if (!config.adminToken && !(Array.isArray(config.adminUserSubs) && config.adminUserSubs.length)) {
          return send(503, { error: '管理接口未启用（服务端未配置 ADMIN_TOKEN 或 ADMIN_USER_SUBS）' })
        }
        if (!isAdmin(req)) {
          if (!hitBucket(`admin-fail:${ipHash(req)}`, 10, 60_000)) {
            return send(429, { error: '管理员凭证尝试过于频繁，请稍后再试' })
          }
          return send(401, { error: '管理员凭证无效或无管理员权限' })
        }

        if (path === '/api/admin/messages' && req.method === 'GET') {
          const page = Math.min(MAX_PAGE, Math.max(1, Number.parseInt(url.searchParams.get('page') || '1', 10) || 1))
          const limit = Math.min(100, Math.max(1, Number.parseInt(url.searchParams.get('limit') || '50', 10) || 50))
          const statusParam = url.searchParams.get('status') || 'all'
          const status = ['all', 'visible', 'hidden'].includes(statusParam) ? statusParam : 'all'
          const q = (url.searchParams.get('q') || '').trim().slice(0, 80)
          const offset = (page - 1) * limit
          let rows
          let total
          if (q) {
            const like = `%${q.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`
            if (status === 'all') {
              rows = db.adminSearch.all(like, like, like, limit, offset)
              total = Number(db.adminSearchCount.get(like, like, like).c)
            } else {
              rows = db.adminStatusSearch.all(status, like, like, like, limit, offset)
              total = Number(db.adminStatusSearchCount.get(status, like, like, like).c)
            }
          } else {
            rows = status === 'all' ? db.adminMessages.all(limit, offset) : db.adminMessagesByStatus.all(status, limit, offset)
            total = Number(status === 'all' ? db.adminCount.get().c : db.adminCountByStatus.get(status).c)
          }
          const pages = Math.max(1, Math.ceil(total / limit))
          return send(200, { page, limit, total, pages, messages: rows.map(adminMessage) })
        }

        const adminMsgMatch = path.match(/^\/api\/admin\/messages\/(\d+)$/)
        if (adminMsgMatch && req.method === 'PATCH') {
          const id = Number(adminMsgMatch[1])
          if (!db.getMessage.get(id)) return send(404, { error: '留言不存在' })
          const body = await readJsonBody(req)
          if (!['visible', 'hidden'].includes(body.status)) {
            return send(400, { error: 'status 只能是 visible 或 hidden' })
          }
          db.updateMessageStatus.run(body.status, id)
          return send(200, { ok: true, status: body.status })
        }
        if (adminMsgMatch && req.method === 'DELETE') {
          db.deleteMessage.run(Number(adminMsgMatch[1]))
          return send(200, { ok: true })
        }

        if (path === '/api/admin/mutes' && req.method === 'GET') {
          const mutes = db.listMutes.all().map((m) => ({
            userSub: m.user_sub,
            reason: m.reason,
            createdAt: new Date(m.created_at).toISOString(),
          }))
          return send(200, { mutes })
        }
        if (path === '/api/admin/mutes' && req.method === 'POST') {
          const body = await readJsonBody(req)
          const userSub = typeof body.userSub === 'string' ? body.userSub.trim() : ''
          if (!userSub || userSub.length > 128) return send(400, { error: 'userSub 无效' })
          db.upsertMute.run(userSub, String(body.reason || '').slice(0, 200), Date.now())
          return send(200, { ok: true })
        }
        const muteMatch = path.match(/^\/api\/admin\/mutes\/([^/]+)$/)
        if (muteMatch && req.method === 'DELETE') {
          let userSub = ''
          try {
            userSub = decodeURIComponent(muteMatch[1]).trim()
          } catch {
            return send(400, { error: 'userSub 编码无效' })
          }
          if (!userSub || userSub.length > 128) return send(400, { error: 'userSub 无效' })
          db.deleteMute.run(userSub)
          return send(200, { ok: true })
        }
      }

      return send(404, { error: '接口不存在' })
    } catch (err) {
      if (err?.status) return send(err.status, { error: err.message })
      console.error('[server] 未处理异常：', err)
      return send(500, { error: '服务器内部错误' })
    }
  })

  const origClose = server.close.bind(server)
  server.close = (cb) => {
    clearInterval(bucketCleaner)
    clearInterval(dbCleaner)
    return origClose(cb)
  }
  server.db = db
  server.endpoints = endpoints
  return server
}
