import crypto from 'node:crypto'

export function base64url(buf) {
  return Buffer.from(buf).toString('base64url')
}

export function randomToken(bytes = 32) {
  return base64url(crypto.randomBytes(bytes))
}

export function pkceChallenge(verifier) {
  return crypto.createHash('sha256').update(verifier).digest('base64url')
}

export function sha256Hex(text) {
  return crypto.createHash('sha256').update(text).digest('hex')
}

function decodePart(part) {
  return JSON.parse(Buffer.from(part, 'base64url').toString('utf8'))
}

export function createJwksVerifier(jwksUrl, fetchImpl = fetch, { timeoutMs = 8000 } = {}) {
  let cachedKeys = new Map()
  let fetchedAt = 0

  async function loadKeys(force = false) {
    if (!force && cachedKeys.size > 0 && Date.now() - fetchedAt < 10 * 60 * 1000) return cachedKeys
    // 未知 kid 触发的强制刷新在 5 秒内只放行一次，避免随机 kid 放大成对 JWKS 的请求风暴
    if (force && fetchedAt && Date.now() - fetchedAt < 5000) return cachedKeys
    const res = await fetchImpl(jwksUrl, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
    })
    if (!res.ok) throw new Error(`JWKS 拉取失败：HTTP ${res.status}`)
    const body = await res.json()
    if (!Array.isArray(body.keys)) throw new Error('JWKS 响应缺少 keys 数组')
    const next = new Map()
    for (const jwk of body.keys) {
      if (
        jwk &&
        jwk.kty === 'RSA' &&
        typeof jwk.kid === 'string' &&
        jwk.kid &&
        (jwk.use === undefined || jwk.use === 'sig') &&
        (jwk.alg === undefined || jwk.alg === 'RS256')
      ) {
        next.set(jwk.kid, jwk)
      }
    }
    cachedKeys = next
    fetchedAt = Date.now()
    return cachedKeys
  }

  return async function verifyIdToken(jwt, { issuer, clientId }) {
    const parts = (jwt || '').split('.')
    if (parts.length !== 3) throw new Error('id_token 格式无效')
    const [h, p, s] = parts
    let header, payload
    try {
      header = decodePart(h)
      payload = decodePart(p)
    } catch {
      throw new Error('id_token 编码解析失败')
    }
    if (!header || typeof header !== 'object' || Array.isArray(header) || !payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw new Error('id_token 结构无效')
    }
    // 只接受 RS256，防止 none 或 HMAC 算法混淆攻击
    if (header.alg !== 'RS256') throw new Error(`不支持的 id_token 签名算法：${header.alg}`)

    let keys = await loadKeys()
    if (header.kid && !keys.has(header.kid)) keys = await loadKeys(true)
    const candidates = header.kid
      ? [keys.get(header.kid)].filter(Boolean)
      : Array.from(keys.values())
    if (candidates.length === 0) throw new Error('JWKS 中找不到匹配的签名公钥')

    const signingInput = Buffer.from(`${h}.${p}`)
    const sig = Buffer.from(s, 'base64url')
    const valid = candidates.some((jwk) => {
      try {
        const key = crypto.createPublicKey({ key: jwk, format: 'jwk' })
        return crypto.verify('sha256', signingInput, key, sig)
      } catch {
        return false
      }
    })
    if (!valid) throw new Error('id_token 签名校验失败')

    const now = Math.floor(Date.now() / 1000)
    if (payload.iss !== issuer) throw new Error(`id_token issuer 不匹配：${payload.iss}`)
    const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud]
    if (!aud.includes(clientId)) throw new Error('id_token aud 与客户端不匹配')
    // OIDC Core 3.1.3.7：多受众必须带 azp；只要 azp 存在就必须等于本客户端
    if (aud.length > 1 && typeof payload.azp !== 'string') throw new Error('id_token 缺少 azp')
    if (payload.azp !== undefined && payload.azp !== clientId) throw new Error('id_token azp 不匹配')
    if (typeof payload.exp !== 'number' || !Number.isFinite(payload.exp) || payload.exp < now - 10) throw new Error('id_token 已过期')
    if (payload.nbf !== undefined && (typeof payload.nbf !== 'number' || !Number.isFinite(payload.nbf))) throw new Error('id_token nbf 无效')
    if (typeof payload.nbf === 'number' && payload.nbf > now + 10) throw new Error('id_token 尚未生效')
    if (typeof payload.sub !== 'string' || !payload.sub) throw new Error('id_token 缺少 sub')

    return payload
  }
}

export async function exchangeCode(config, endpoints, code, codeVerifier, fetchImpl = fetch) {
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: config.redirectUri,
    code_verifier: codeVerifier,
  })
  const headers = {
    'Content-Type': 'application/x-www-form-urlencoded',
    Accept: 'application/json',
  }

  if (config.tokenAuthMethod === 'client_secret_basic') {
    // RFC 6749 §2.3.1：Basic 前需分别对 client_id / secret 做表单编码
    const basic = Buffer.from(
      `${encodeURIComponent(config.clientId)}:${encodeURIComponent(config.clientSecret)}`,
    ).toString('base64')
    headers.Authorization = `Basic ${basic}`
  } else if (config.tokenAuthMethod === 'client_secret_post') {
    body.set('client_id', config.clientId)
    body.set('client_secret', config.clientSecret)
  } else {
    body.set('client_id', config.clientId)
  }

  const res = await fetchImpl(endpoints.tokenUrl, {
    method: 'POST',
    headers,
    body: body.toString(),
    signal: AbortSignal.timeout(config.fetchTimeoutMs),
  })
  const text = await res.text()
  let data = null
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error(`Token 端点返回非 JSON（HTTP ${res.status}）`)
  }
  if (!res.ok) {
    throw new Error(`换取 token 失败（HTTP ${res.status}）：${data?.error || text.slice(0, 120)}`)
  }
  if (!data.id_token || !data.access_token) throw new Error('Token 响应缺少 id_token 或 access_token')
  return data
}

export async function fetchUserInfo(endpoints, accessToken, timeoutMs, fetchImpl = fetch) {
  const res = await fetchImpl(endpoints.userInfoUrl, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    signal: AbortSignal.timeout(timeoutMs),
  })
  if (!res.ok) throw new Error(`userinfo 请求失败：HTTP ${res.status}`)
  return res.json()
}

export function normalizeProfile(claims, issuerUrl) {
  const sub = typeof claims.sub === 'string' ? claims.sub : ''
  if (!sub) throw new Error('用户身份缺少 sub')
  const rawNick =
    (typeof claims.nickname === 'string' && claims.nickname.trim()) ||
    (typeof claims.preferred_username === 'string' && claims.preferred_username.trim()) ||
    (typeof claims.name === 'string' && claims.name.trim()) ||
    (typeof claims.username === 'string' && claims.username.trim()) ||
    `用户${sub.slice(0, 6)}`
  const nickname = Array.from(rawNick.replace(/[\u0000-\u001f\u007f<>]/g, '').trim()).slice(0, 20).join('') || `用户${sub.slice(0, 6)}`
  const usernameClaim = typeof claims.preferred_username === 'string' ? claims.preferred_username : typeof claims.username === 'string' ? claims.username : ''
  const username = Array.from(usernameClaim.replace(/[\u0000-\u001f\u007f<>]/g, '').trim()).slice(0, 64).join('')

  const rawAvatar = [claims.picture, claims.avatar_url, claims.avatar].find(
    (v) => typeof v === 'string' && v.trim().length > 0 && v.length <= 512,
  )
  let avatar = null
  if (typeof rawAvatar === 'string') {
    try {
      const u = rawAvatar.startsWith('/') && !rawAvatar.startsWith('//')
        ? new URL(rawAvatar, issuerUrl)
        : new URL(rawAvatar)
      const isLocalHttp = u.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(u.hostname)
      if (u.protocol === 'https:' || isLocalHttp) avatar = u.href
    } catch {
      avatar = null
    }
  }

  return { sub, username, nickname, avatar }
}
