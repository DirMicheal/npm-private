#!/bin/bash

echo "=========================================="
echo "  NPM 私有仓库管理系统 - 启动脚本"
echo "=========================================="
echo ""

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

cd "$ROOT_DIR"

echo "📦 安装依赖..."
pnpm install

echo ""
echo "🔨 构建存储层..."
pnpm --filter @npm-private/storage build

echo ""
echo "🔨 构建 verdaccio 插件..."
pnpm --filter @npm-private/verdaccio-plugin build

echo ""
echo "📁 创建数据目录..."
mkdir -p packages/verdaccio-plugin/data

echo ""
echo "=========================================="
echo "  启动服务（开发模式）"
echo "=========================================="
echo ""
echo "📡 Registry 服务:  http://localhost:4873"
echo "🌐 管理后台 API:  http://localhost:3000/api"
echo "🎨 前端管理平台:  http://localhost:5173"
echo ""
echo "💡 默认管理员账号: admin / admin123"
echo ""

concurrently \
  --names "registry,api,web" \
  --prefix-colors "green,blue,yellow" \
  "pnpm --filter @npm-private/verdaccio-plugin start" \
  "pnpm --filter @npm-private/admin-api start:dev" \
  "pnpm --filter @npm-private/admin-web dev"
