import http from 'node:http'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'
import { loadConfig, discoverOidc } from '../src/config.mjs'
import { createGuestbookServer } from '../src/server.mjs'

function listen(server) {
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server.address().port)))
}

// 1. 起一个内存里的模拟 FurID（支持 Discovery、PKCE S256、RS256 签名 id_token、userinfo）
const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 })
const pubJwk = publicKey.export({ format: 'jwk' })
pubJwk.kid = 'test-kid-1'
pubJwk.alg = 'RS256'
pubJwk.use = 'sig'

const authCodes = new Map()
let idTokenKidOverride = null
let idTokenAzpOverride = null
let userInfoSubOverride = null

const mockFurid = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost')
  const sendJson = (status, data) => {
    res.writeHead(status, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify(data))
  }

  if (url.pathname === '/.well-known/openid-configuration') {
    const issuer = mockFurid.issuer
    return sendJson(200, {
      issuer,
      authorization_endpoint: `${issuer}/oauth2/authorize`,
      token_endpoint: `${issuer}/oauth2/token`,
      userinfo_endpoint: `${issuer}/userinfo`,
      jwks_uri: `${issuer}/oauth2/jwks`,
    })
  }

  if (url.pathname === '/oauth2/jwks') {
    return sendJson(200, { keys: [pubJwk] })
  }

  if (url.pathname === '/oauth2/authorize') {
    const code = crypto.randomBytes(16).toString('hex')
    authCodes.set(code, {
      clientId: url.searchParams.get('client_id'),
      redirectUri: url.searchParams.get('redirect_uri'),
      codeChallenge: url.searchParams.get('code_challenge'),
      scope: url.searchParams.get('scope') || '',
    })
    const target = new URL(url.searchParams.get('redirect_uri'))
    target.searchParams.set('code', code)
    target.searchParams.set('state', url.searchParams.get('state'))
    res.writeHead(302, { Location: target.toString() })
    return res.end()
  }

  if (url.pathname === '/oauth2/token' && req.method === 'POST') {
    const params = new URLSearchParams(await new Promise((resolve) => {
      let b = ''
      req.on('data', (c) => (b += c))
      req.on('end', () => resolve(b))
    }))
    let reqClientId = params.get('client_id')
    let reqSecret = params.get('client_secret')
    const authHeader = req.headers.authorization || ''
    if (authHeader.startsWith('Basic ')) {
      const decoded = Buffer.from(authHeader.slice(6), 'base64').toString('utf8')
      const idx = decoded.indexOf(':')
      reqClientId = decodeURIComponent(decoded.slice(0, idx))
      reqSecret = decodeURIComponent(decoded.slice(idx + 1))
    }

    const code = params.get('code')
    const saved = authCodes.get(code)
    authCodes.delete(code)
    if (!saved || saved.clientId !== reqClientId || reqSecret !== CLIENT_SECRET) {
      return sendJson(400, { error: 'invalid_grant' })
    }
    const computedChallenge = crypto.createHash('sha256').update(params.get('code_verifier')).digest('base64url')
    if (computedChallenge !== saved.codeChallenge) {
      return sendJson(400, { error: 'invalid_grant_pkce' })
    }

    const now = Math.floor(Date.now() / 1000)
    const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid: idTokenKidOverride || 'test-kid-1' })).toString('base64url')
    const payload = Buffer.from(
      JSON.stringify({
        iss: mockFurid.issuer,
        sub: 'user-uuid-0001',
        aud: saved.clientId,
        iat: now,
        exp: now + 300,
        ...(idTokenAzpOverride ? { azp: idTokenAzpOverride } : {}),
        nickname: '小福狸<测试>',
        preferred_username: 'furry_tester',
        picture: '/avatars/test-pic.webp',
      }),
    ).toString('base64url')
    const sig = crypto.sign('sha256', Buffer.from(`${header}.${payload}`), privateKey).toString('base64url')
    return sendJson(200, {
      access_token: 'mock-access-token-123',
      id_token: `${header}.${payload}.${sig}`,
      token_type: 'Bearer',
      expires_in: 900,
      scope: saved.scope,
    })
  }

  if (url.pathname === '/userinfo') {
    if (req.headers.authorization !== 'Bearer mock-access-token-123') {
      return sendJson(401, { error: 'invalid_token' })
    }
    return sendJson(200, {
      sub: userInfoSubOverride || 'user-uuid-0001',
      preferred_username: 'furry_tester',
      nickname: '小福狸<测试>',
      picture: '/avatars/test-pic.webp',
    })
  }

  sendJson(404, { error: 'not_found' })
})

const mockPort = await listen(mockFurid)
mockFurid.issuer = `http://127.0.0.1:${mockPort}`

const CLIENT_ID = 'fur_testclient123'
const CLIENT_SECRET = 'fursec_test_secret_456'
const SITE_ORIGIN = 'http://localhost:5173'

const config = loadConfig({
  OIDC_ISSUER: mockFurid.issuer,
  OIDC_CLIENT_ID: CLIENT_ID,
  OIDC_CLIENT_SECRET: CLIENT_SECRET,
  OIDC_REDIRECT_URI: 'http://127.0.0.1:8787/auth/callback',
  SITE_FRONTEND_URL: SITE_ORIGIN,
  SITE_ORIGINS: `${SITE_ORIGIN},https://fuzstar.org`,
  RETURN_PATH: '/guestbook',
  ADMIN_TOKEN: 'test-admin-token-super-secret',
  POST_COOLDOWN_SECONDS: '30',
  POST_DAILY_LIMIT: '5',
  DB_PATH: ':memory:',
  COOKIE_SECURE: 'false',
  MSG_MAX_LEN: '100',
  BLOCKED_WORDS: '赌博,加群领福利',
})

const endpoints = await discoverOidc(config)
const gb = createGuestbookServer(config, endpoints)
const gbPort = await listen(gb)
const API = `http://127.0.0.1:${gbPort}`
config.redirectUri = `${API}/auth/callback`

function cookieHeaderFrom(res) {
  const setCookies = res.headers.getSetCookie()
  const jar = new Map()
  for (const sc of setCookies) {
    const [pair] = sc.split(';')
    const idx = pair.indexOf('=')
    jar.set(pair.slice(0, idx), pair.slice(idx + 1))
  }
  return jar
}

let passed = 0
async function step(name, fn) {
  await fn()
  passed += 1
  console.log(`  ✔ ${name}`)
}

try {
  let jar = new Map()
  const cookieStr = (j = jar) => Array.from(j.entries()).map(([k, v]) => `${k}=${v}`).join('; ')
  const apiFetch = (path, opts = {}, j = jar) => {
    const headers = { Origin: SITE_ORIGIN, ...(opts.headers || {}) }
    if (j.size) headers.Cookie = cookieStr(j)
    return fetch(`${API}${path}`, { ...opts, headers, redirect: 'manual' })
  }
  const freshLoginCallback = async () => {
    const r1 = await fetch(`${API}/auth/login`, { redirect: 'manual' })
    const r2 = await fetch(r1.headers.get('location'), { redirect: 'manual' })
    const cb = new URL(r2.headers.get('location'))
    return apiFetch(`${cb.pathname}${cb.search}`, {}, cookieHeaderFrom(r1))
  }

  await step('拒绝与配置不一致的 OIDC Discovery issuer 与伪造端点', async () => {
    const fakeFetch = async () => new Response(JSON.stringify({
      issuer: 'https://evil.example',
      authorization_endpoint: 'https://evil.example/auth',
      token_endpoint: 'https://evil.example/token',
      userinfo_endpoint: 'https://evil.example/userinfo',
      jwks_uri: 'https://evil.example/jwks',
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    await assert.rejects(() => discoverOidc(config, fakeFetch), /issuer/)
  })

  await step('健康检查与公开读取未登录也可访问', async () => {
    assert.equal((await fetch(`${API}/api/health`)).status, 200)
    const res = await fetch(`${API}/api/messages`)
    assert.equal(res.status, 200)
    const data = await res.json()
    assert.equal(data.total, 0)
  })

  await step('未登录发留言被拒（401）', async () => {
    const res = await apiFetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: '测试' }),
    })
    assert.equal(res.status, 401)
  })

  await step('非白名单 Origin 写请求与预检被拦截（403）', async () => {
    const bad = await fetch(`${API}/api/messages`, {
      method: 'POST',
      headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: 'x' }),
    })
    assert.equal(bad.status, 403)
    const pre = await fetch(`${API}/api/messages`, { method: 'OPTIONS', headers: { Origin: 'https://evil.example' } })
    assert.equal(pre.status, 403)
    const goodPre = await fetch(`${API}/api/messages`, {
      method: 'OPTIONS',
      headers: { Origin: SITE_ORIGIN, 'Access-Control-Request-Method': 'POST' },
    })
    assert.equal(goodPre.status, 204)
    assert.equal(await goodPre.text(), '')
    assert.equal(goodPre.headers.get('access-control-allow-credentials'), 'true')
  })

  await step('完整 OIDC + PKCE S256 登录流程（登录回跳 + HttpOnly 会话 Cookie）', async () => {
    const r1 = await apiFetch('/auth/login?return_to=/guestbook')
    assert.equal(r1.status, 302)
    const authLoc = new URL(r1.headers.get('location'))
    assert.equal(authLoc.origin + authLoc.pathname, `${mockFurid.issuer}/oauth2/authorize`)
    assert.equal(authLoc.searchParams.get('code_challenge_method'), 'S256')
    assert.equal(authLoc.searchParams.get('client_id'), CLIENT_ID)
    jar = cookieHeaderFrom(r1)

    const r2 = await fetch(authLoc.toString(), { redirect: 'manual' })
    assert.equal(r2.status, 302)
    const callbackUrl = r2.headers.get('location')

    const r3 = await apiFetch(callbackUrl.replace(API, ''))
    assert.equal(r3.status, 302)
    assert.equal(r3.headers.get('location'), `${SITE_ORIGIN}/guestbook`)
    const sessionCookies = cookieHeaderFrom(r3)
    for (const [k, v] of sessionCookies) jar.set(k, v)

    const me = await apiFetch('/api/auth/me').then((r) => r.json())
    assert.equal(me.authenticated, true)
    assert.equal(me.user.sub, 'user-uuid-0001')
    assert.equal(me.user.username, 'furry_tester')
    assert.equal(me.user.nickname, '小福狸测试') // <> 已过滤
    assert.equal(me.user.avatar, `${mockFurid.issuer}/avatars/test-pic.webp`) // 相对路径已按 issuer 拼全

    const setCookieRaw = r3.headers.getSetCookie().find((s) => s.startsWith(`${config.cookieName}=`))
    assert.match(setCookieRaw, /HttpOnly/)
    assert.match(setCookieRaw, /SameSite=Lax/)
  })

  await step('伪造回调（缺少 state Cookie / 重放同一 state）被拒绝', async () => {
    const r1 = await fetch(`${API}/auth/login`, { redirect: 'manual' })
    const loc = new URL(r1.headers.get('location'))
    const r2 = await fetch(loc.toString(), { redirect: 'manual' })
    const cb = new URL(r2.headers.get('location'))
    // 无 Cookie 直接打回调
    const noCookie = await fetch(`${API}${cb.pathname}${cb.search}`, { redirect: 'manual' })
    assert.match(noCookie.headers.get('location'), /login_error=invalid_state/)
    // 重放刚用过的 state
    const replay = await apiFetch(`${cb.pathname}${cb.search}`)
    assert.match(replay.headers.get('location'), /login_error=invalid_state/)
  })

  await step('拒绝伪造签名的 id_token（kid 不匹配或签名篡改）', async () => {
    idTokenKidOverride = 'evil-kid'
    const r1 = await fetch(`${API}/auth/login`, { redirect: 'manual' })
    const r2 = await fetch(r1.headers.get('location'), { redirect: 'manual' })
    const cb = new URL(r2.headers.get('location'))
    const res = await apiFetch(`${cb.pathname}${cb.search}`, {}, cookieHeaderFrom(r1))
    assert.match(res.headers.get('location'), /login_error=auth_failed/)
    idTokenKidOverride = null
  })

  await step('拒绝 azp 与客户端不一致的 id_token', async () => {
    idTokenAzpOverride = 'other-client'
    try {
      const res = await freshLoginCallback()
      assert.match(res.headers.get('location'), /login_error=auth_failed/)
    } finally {
      idTokenAzpOverride = null
    }
  })

  await step('拒绝 userinfo sub 与 id_token 不一致的账号混淆', async () => {
    userInfoSubOverride = 'attacker-sub'
    try {
      const res = await freshLoginCallback()
      assert.match(res.headers.get('location'), /login_error=auth_failed/)
    } finally {
      userInfoSubOverride = null
    }
  })

  await step('正常发留言 + 昵称自动取自 FurID 身份', async () => {
    const res = await apiFetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: '  大家都记得今晚为什么平安。\n\n  ' }),
    })
    assert.equal(res.status, 201)
    const data = await res.json()
    assert.equal(data.message.nickname, '小福狸测试')
    assert.equal(data.message.content, '大家都记得今晚为什么平安。')
    assert.equal(data.message.userSub, undefined)
  })

  await step('冷却期限流（30 秒内连发返回 429 + Retry-After）', async () => {
    const res = await apiFetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: '第二条马上发' }),
    })
    assert.equal(res.status, 429)
    assert.ok(res.headers.get('retry-after'))
  })

  await step('绕过冷却后可拦截外链、超长文本与屏蔽词', async () => {
    // 直接把测试时间往前推 60 秒绕过冷却
    const rows = gb.db.raw.prepare('SELECT MAX(created_at) AS m FROM messages').get()
    gb.db.raw.prepare('UPDATE messages SET created_at = ? WHERE created_at = ?').run(Number(rows.m) - 60_000, Number(rows.m))

    const post = (content) =>
      apiFetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      })

    assert.equal((await post('来看看 https://spam.example.com 好东西')).status, 400)
    assert.equal((await post('看 www.spam.example')).status, 400)
    assert.equal((await post('字'.repeat(101))).status, 400)
    assert.equal((await post('这条涉嫌赌博')).status, 400)

    // 蜜罐假成功但不落库
    const before = gb.db.publicCount.get().c
    const hpRes = await apiFetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: '机器人留言', website: 'http://bot.example' }),
    })
    assert.equal(hpRes.status, 200)
    assert.equal(Number(gb.db.publicCount.get().c), Number(before))

    // 前端只返回纯文本 JSON，不渲染 HTML
    const okRes = await post('<b>加粗吗？</b> 不，只是纯文本')
    assert.equal(okRes.status, 201)
    const okData = await okRes.json()
    assert.equal(okData.message.content, '<b>加粗吗？</b> 不，只是纯文本')
  })

  await step('非作者不能删别人留言；作者可删自己的留言', async () => {
    gb.db.insertMessage.run('other-user-999', '别人', null, '别人的留言', 'visible', null, Date.now() - 999999)
    const otherRow = gb.db.raw.prepare("SELECT id FROM messages WHERE user_sub = 'other-user-999'").get()
    const forbidden = await apiFetch(`/api/messages/${otherRow.id}`, { method: 'DELETE' })
    assert.equal(forbidden.status, 403)

    const mine = gb.db.raw.prepare("SELECT id FROM messages WHERE user_sub = 'user-uuid-0001' ORDER BY id DESC LIMIT 1").get()
    const own = await apiFetch(`/api/messages/${mine.id}`, { method: 'DELETE' })
    assert.equal(own.status, 200)
  })

  await step('管理员鉴权、隐藏留言、禁言与解禁', async () => {
    const noAuth = await fetch(`${API}/api/admin/messages`)
    assert.equal(noAuth.status, 401)
    const badAuth = await fetch(`${API}/api/admin/messages`, { headers: { Authorization: 'Bearer wrong' } })
    assert.equal(badAuth.status, 401)

    const adminHeaders = { Authorization: 'Bearer test-admin-token-super-secret', 'Content-Type': 'application/json' }
    const allRes = await fetch(`${API}/api/admin/messages?status=all`, { headers: adminHeaders }).then((r) => r.json())
    const target = allRes.messages.find((m) => m.userSub === 'user-uuid-0001')
    assert.ok(target)

    const hideRes = await fetch(`${API}/api/admin/messages/${target.id}`, {
      method: 'PATCH',
      headers: adminHeaders,
      body: JSON.stringify({ status: 'hidden' }),
    })
    assert.equal(hideRes.status, 200)

    const publicList = await fetch(`${API}/api/messages`).then((r) => r.json())
    assert.equal(publicList.messages.some((m) => m.id === target.id), false)

    const mute = await fetch(`${API}/api/admin/mutes`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({ userSub: 'user-uuid-0001', reason: '测试禁言' }),
    })
    assert.equal(mute.status, 200)

    const meMuted = await apiFetch('/api/auth/me').then((r) => r.json())
    assert.equal(meMuted.muted, true)

    const blocked = await apiFetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: '被禁言后发言' }),
    })
    assert.equal(blocked.status, 403)
    assert.equal((await blocked.json()).code, 'MUTED')

    await fetch(`${API}/api/admin/mutes/user-uuid-0001`, { method: 'DELETE', headers: adminHeaders })

    const badEncoded = await fetch(`${API}/api/admin/mutes/%E0%A4%A`, { method: 'DELETE', headers: adminHeaders })
    assert.equal(badEncoded.status, 400)
  })

  await step('FurID 会话管理员白名单、关键词搜索、驼峰禁言列表与 503 开关', async () => {
    // 未加入白名单前：会话本人不是管理员，带 Cookie 访问管理接口 401
    const meBefore = await apiFetch('/api/auth/me').then((r) => r.json())
    assert.equal(meBefore.isAdmin, false)
    assert.equal((await apiFetch('/api/admin/messages')).status, 401)

    config.adminUserSubs.push('user-uuid-0001')
    const meAfter = await apiFetch('/api/auth/me').then((r) => r.json())
    assert.equal(meAfter.isAdmin, true)

    // 仅凭会话 Cookie（不带 Bearer）即可读取管理列表并分页
    const viaSession = await apiFetch('/api/admin/messages?status=visible&limit=5')
    assert.equal(viaSession.status, 200)
    const listData = await viaSession.json()
    assert.ok(Array.isArray(listData.messages) && typeof listData.pages === 'number')

    // 服务端关键词搜索（昵称匹配 + LIKE 通配符转义不报错）
    const byNick = await apiFetch(`/api/admin/messages?q=${encodeURIComponent('小福狸')}`).then((r) => r.json())
    assert.ok(byNick.total >= 1)
    assert.ok(byNick.messages.every((m) => m.nickname.includes('小福狸') || m.content.includes('小福狸') || m.userSub.includes('小福狸')))
    const escaped = await apiFetch('/api/admin/messages?q=%25')
    assert.equal(escaped.status, 200)

    // Cookie 模式下的跨站写请求 Origin 防护
    const csrf = await apiFetch('/api/admin/messages/1', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
      body: JSON.stringify({ status: 'hidden' }),
    }, jar)
    assert.equal(csrf.status, 403)

    // 禁言列表字段统一驼峰
    const adminHeaders = { Authorization: 'Bearer test-admin-token-super-secret', 'Content-Type': 'application/json' }
    await fetch(`${API}/api/admin/mutes`, {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({ userSub: 'mutes-format-check', reason: '格式测试' }),
    })
    const mutesData = await apiFetch('/api/admin/mutes').then((r) => r.json())
    const m = mutesData.mutes.find((x) => x.userSub === 'mutes-format-check')
    assert.ok(m && m.reason === '格式测试' && typeof m.createdAt === 'string' && !('user_sub' in m))
    await fetch(`${API}/api/admin/mutes/mutes-format-check`, { method: 'DELETE', headers: adminHeaders })

    // 两种凭证都未配置时管理接口关闭（503）
    const savedToken = config.adminToken
    config.adminToken = ''
    config.adminUserSubs.length = 0
    assert.equal((await apiFetch('/api/admin/messages')).status, 503)
    config.adminToken = savedToken
  })

  await step('管理接口连续错误凭证触发限流', async () => {
    let lastStatus = 0
    for (let i = 0; i < 12; i += 1) {
      const res = await fetch(`${API}/api/admin/messages`, { headers: { Authorization: `Bearer wrong-${i}` } })
      lastStatus = res.status
      if (lastStatus === 429) break
      assert.equal(res.status, 401)
    }
    assert.equal(lastStatus, 429)
  })

  await step('登出后会话立即失效', async () => {
    const out = await apiFetch('/api/auth/logout', { method: 'POST' })
    assert.equal(out.status, 200)
    jar = cookieHeaderFrom(out)
    const me = await apiFetch('/api/auth/me', {}, new Map()).then((r) => r.json())
    assert.equal(me.authenticated, false)
  })

  await step('TRUST_PROXY 仅信任最右侧合法 XFF，防伪造绕过限流', async () => {
    const saved = config.trustProxy
    config.trustProxy = 'true'
    try {
      let last = 0
      for (let i = 0; i < 12; i += 1) {
        const res = await fetch(`${API}/api/admin/messages`, {
          headers: {
            Authorization: `Bearer wrong-xff-${i}`,
            'X-Forwarded-For': `203.0.113.${i + 1}, 10.0.0.9`,
          },
        })
        last = res.status
        if (last === 429) break
        assert.equal(res.status, 401)
      }
      assert.equal(last, 429)
    } finally {
      config.trustProxy = saved
    }
  })

  console.log(`\n全部通过：${passed} 个测试场景 ✅`)
} finally {
  gb.closeAllConnections?.()
  await new Promise((resolve) => gb.close(resolve))
  gb.db.close()
  mockFurid.closeAllConnections?.()
  await new Promise((resolve) => mockFurid.close(resolve))
}
