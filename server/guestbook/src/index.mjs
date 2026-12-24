import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { loadConfig, discoverOidc } from './config.mjs'
import { createGuestbookServer } from './server.mjs'

const envPath = process.env.ENV_FILE || fileURLToPath(new URL('../.env', import.meta.url))
if (existsSync(envPath)) {
  process.loadEnvFile(envPath)
}

async function main() {
  const config = loadConfig(process.env)
  const endpoints = await discoverOidc(config)
  const server = createGuestbookServer(config, endpoints)

  const shutdown = (signal) => {
    console.log(`收到 ${signal}，正在关闭留言板服务...`)
    server.close(() => {
      server.db.close()
      process.exit(0)
    })
  }
  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('SIGTERM', () => shutdown('SIGTERM'))

  server.listen(config.port, config.host, () => {
    console.log(`留言板后端已启动：http://${config.host}:${config.port}`)
    console.log(`OIDC Issuer：${endpoints.issuer}，客户端类型：${config.tokenAuthMethod}`)
    console.log(`允许前端 Origin：${config.allowedOrigins.join(', ')}`)
    if (!config.adminToken && !(config.adminUserSubs && config.adminUserSubs.length)) {
      console.warn('提示：未设置 ADMIN_TOKEN 或 ADMIN_USER_SUBS，管理接口当前处于关闭状态。')
    }
  })
}

main().catch((err) => {
  console.error('留言板后端启动失败：', err.message)
  process.exit(1)
})
