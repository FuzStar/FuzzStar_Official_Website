#!/usr/bin/env bash
# 在任意能访问 https://id.fuzstar.org 的机器上执行：
#   chmod +x register-oidc-client.sh
#   ADMIN_ACCESS_TOKEN="你的IdP管理员访问令牌" ./register-oidc-client.sh
# 自动读取上级目录 .env 里的 client_id / client_secret / redirect_uri，保证两边完全一致。
set -euo pipefail
cd "$(dirname "$0")"

if [ -z "${ADMIN_ACCESS_TOKEN:-}" ]; then
  echo "错误：请先设置环境变量 ADMIN_ACCESS_TOKEN（IdP 后台具有 ADMIN 角色的访问令牌）" >&2
  exit 1
fi

set -a
source ../.env
set +a

curl -sS -X POST "${OIDC_ISSUER}/api/v1/admin/oidc/clients"   -H "Authorization: Bearer ${ADMIN_ACCESS_TOKEN}"   -H "Content-Type: application/json"   -d "$(cat <<JSON
{
  "clientId": "${OIDC_CLIENT_ID}",
  "clientName": "星绒社区留言板",
  "clientSecret": "${OIDC_CLIENT_SECRET}",
  "redirectUris": ["${OIDC_REDIRECT_URI}"],
  "scopes": ["openid", "profile"]
}
JSON
)"
echo
