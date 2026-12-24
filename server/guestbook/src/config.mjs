function requireEnv(env, key) {
  const value = (env[key] || '').trim()
  if (!value) throw new Error(`缺少必需环境变量：${key}`)
  return value
}

function intEnv(env, key, fallback, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) {
  const raw = (env[key] || '').trim()
  if (!raw) return fallback
  const n = Number(raw)
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new Error(`环境变量 ${key} 必须是 ${min}～${max} 的整数`)
  }
  return n
}

function boolEnv(env, key, fallback) {
  const raw = (env[key] || '').trim().toLowerCase()
  if (!raw || raw === 'auto') return fallback
  if (['1', 'true', 'yes', 'on'].includes(raw)) return true
  if (['0', 'false', 'no', 'off'].includes(raw)) return false
  throw new Error(`环境变量 ${key} 只能是 true/false`)
}

function normalizeOrigin(urlStr) {
  try {
    return new URL(urlStr).origin
  } catch {
    throw new Error(`无效的 URL/Origin：${urlStr}`)
  }
}

export function loadConfig(env = process.env) {
  const issuer = requireEnv(env, 'OIDC_ISSUER').replace(/\/+$/, '')
  const siteFrontendUrl = requireEnv(env, 'SITE_FRONTEND_URL').replace(/\/+$/, '')
  const redirectUri = requireEnv(env, 'OIDC_REDIRECT_URI')
  new URL(redirectUri)

  const siteOrigin = normalizeOrigin(siteFrontendUrl)
  const extraOrigins = (env.SITE_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map(normalizeOrigin)
  const allowedOrigins = Array.from(new Set([siteOrigin, ...extraOrigins]))

  const cookieSecureRaw = (env.COOKIE_SECURE || 'auto').trim().toLowerCase()
  const cookieSecure =
    !cookieSecureRaw || cookieSecureRaw === 'auto'
      ? new URL(redirectUri).protocol === 'https:'
      : boolEnv(env, 'COOKIE_SECURE', true)

  const adminToken = (env.ADMIN_TOKEN || '').trim()
  const adminUserSubs = (env.ADMIN_USER_SUBS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  const ipHashSecret = env.IP_HASH_SECRET || adminToken || ''

  const cookieName = (env.SESSION_COOKIE_NAME || 'fz_guestbook_session').trim()
  if (!/^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/.test(cookieName)) {
    throw new Error('SESSION_COOKIE_NAME 包含非法字符')
  }
  const cookieDomain = (env.SESSION_COOKIE_DOMAIN || '').trim()
  if (cookieDomain && !/^\.?[a-z0-9-]+(?:\.[a-z0-9-]+)*$/i.test(cookieDomain)) {
    throw new Error('SESSION_COOKIE_DOMAIN 无效')
  }
  const defaultReturnPathRaw = (env.RETURN_PATH || '/guestbook').trim()
  const defaultReturnPath =
    defaultReturnPathRaw.startsWith('/') &&
    !defaultReturnPathRaw.startsWith('//') &&
    defaultReturnPathRaw.length <= 200 &&
    !/[\u0000-\u001f\u007f\\]/.test(defaultReturnPathRaw)
      ? defaultReturnPathRaw
      : '/'

  const tokenAuthMethodRaw = (env.OIDC_TOKEN_AUTH_METHOD || 'auto').trim()
  const clientSecret = env.OIDC_CLIENT_SECRET || ''
  const tokenAuthMethod =
    tokenAuthMethodRaw === 'auto'
      ? clientSecret
        ? 'client_secret_basic'
        : 'none'
      : tokenAuthMethodRaw

  if (!['client_secret_basic', 'client_secret_post', 'none'].includes(tokenAuthMethod)) {
    throw new Error('OIDC_TOKEN_AUTH_METHOD 只支持 auto / client_secret_basic / client_secret_post / none')
  }
  if (tokenAuthMethod !== 'none' && !clientSecret) {
    throw new Error(`OIDC_TOKEN_AUTH_METHOD=${tokenAuthMethod} 需要配置 OIDC_CLIENT_SECRET`)
  }

  return {
    host: (env.HOST || '127.0.0.1').trim(),
    port: intEnv(env, 'PORT', 8787, { min: 1, max: 65535 }),
    dbPath: (env.DB_PATH || './data/guestbook.db').trim(),
    issuer,
    clientId: requireEnv(env, 'OIDC_CLIENT_ID'),
    clientSecret,
    tokenAuthMethod,
    redirectUri,
    scopes: (env.OIDC_SCOPES || 'openid profile').trim(),
    endpointOverrides: {
      authorizeUrl: (env.OIDC_AUTHORIZE_URL || '').trim(),
      tokenUrl: (env.OIDC_TOKEN_URL || '').trim(),
      userInfoUrl: (env.OIDC_USERINFO_URL || '').trim(),
      jwksUrl: (env.OIDC_JWKS_URL || '').trim(),
    },
    fetchTimeoutMs: intEnv(env, 'OIDC_FETCH_TIMEOUT_MS', 8000, { min: 1000, max: 60000 }),
    siteFrontendUrl,
    defaultReturnPath,
    allowedOrigins,
    cookieName,
    stateCookieName: `${cookieName}_oauth`,
    sessionTtlSec: intEnv(env, 'SESSION_TTL_SECONDS', 604800, { min: 60 }),
    cookieDomain,
    cookieSecure,
    adminToken,
    adminUserSubs,
    trustProxy: (env.TRUST_PROXY || 'false').trim().toLowerCase(),
    ipHashSecret,
    msgMinLen: intEnv(env, 'MSG_MIN_LEN', 1, { min: 1, max: 100 }),
    msgMaxLen: intEnv(env, 'MSG_MAX_LEN', 300, { min: 10, max: 5000 }),
    postCooldownSec: intEnv(env, 'POST_COOLDOWN_SECONDS', 30, { min: 0, max: 86400 }),
    postDailyLimit: intEnv(env, 'POST_DAILY_LIMIT', 50, { min: 1, max: 100000 }),
    allowUrls: boolEnv(env, 'ALLOW_URLS', false),
    blockedWords: (env.BLOCKED_WORDS || '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
    readRatePerMin: intEnv(env, 'READ_RATE_PER_MIN', 120, { min: 5, max: 100000 }),
  }
}

export async function discoverOidc(config, fetchImpl = fetch) {
  const url = `${config.issuer}/.well-known/openid-configuration`
  let disc = {}
  const res = await fetchImpl(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(config.fetchTimeoutMs),
  }).catch((err) => {
    throw new Error(`无法连接 OIDC Discovery（${url}）：${err.message}`)
  })
  if (!res.ok) {
    throw new Error(`OIDC Discovery 返回 HTTP ${res.status}（${url}），请检查 OIDC_ISSUER 是否指向 FurID 正确地址`)
  }
  disc = await res.json()
  if (!disc || typeof disc !== 'object' || Array.isArray(disc)) {
    throw new Error('OIDC Discovery 响应格式无效')
  }

  const discoveredIssuer =
    typeof disc.issuer === 'string' ? disc.issuer.replace(/\/+$/, '') : ''
  if (!discoveredIssuer || discoveredIssuer !== config.issuer) {
    throw new Error('OIDC Discovery 的 issuer 与 OIDC_ISSUER 不一致')
  }

  const pick = (override, key) => {
    const value = override || disc[key]
    if (typeof value !== 'string' || !value.trim()) {
      throw new Error(`OIDC 端点缺失或无效：${key}（可通过环境变量手动覆盖）`)
    }
    let parsed
    try {
      parsed = new URL(value)
    } catch {
      throw new Error(`OIDC 端点 URL 无效：${key}（可通过环境变量手动覆盖）`)
    }
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      throw new Error(`OIDC 端点协议不受支持：${key}（仅允许 http/https）`)
    }
    return value
  }

  return {
    issuer: config.issuer,
    authorizeUrl: pick(config.endpointOverrides.authorizeUrl, 'authorization_endpoint'),
    tokenUrl: pick(config.endpointOverrides.tokenUrl, 'token_endpoint'),
    userInfoUrl: pick(config.endpointOverrides.userInfoUrl, 'userinfo_endpoint'),
    jwksUrl: pick(config.endpointOverrides.jwksUrl, 'jwks_uri'),
  }
}
