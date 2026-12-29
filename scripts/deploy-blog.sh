#!/bin/bash
# 一键部署 astro-pure 博客到 GitHub（jimdengdev/astro-pure → main）
# 推送后 Vercel 自动构建部署
#
# 安全约束：
# - 推送前先跑完整构建（astro check + build），构建不过不提交
# - 拒绝提交 .env*（.env.example 除外）与疑似硬编码密钥
# - 只暂存已跟踪文件的修改 + src/content、public 下的新文件，
#   不再 git add . 无差别扫入工作区杂文件

set -e
cd "$(dirname "$0")/.."

TITLE="${1:-}"

if [ -z "$(git status --porcelain)" ]; then
  echo "✅ 没有需要部署的变更"
  exit 0
fi

if [ -z "$TITLE" ]; then
  TITLE=$(git status --porcelain src/content/blog/ | head -1 | sed 's|.*blog/||; s|\.md.*||; s|-en$||')
  [ -z "$TITLE" ] && TITLE="update blog"
fi

echo "🔍 构建检查（构建不过不推送）..."
bun run build

echo "📦 暂存变更..."
git add -u
git add src/content public 2>/dev/null || true

if git diff --cached --name-only | grep -E '(^|/)\.env(\.|$)' | grep -v '\.env\.example$' >/dev/null; then
  echo "❌ 暂存区包含 .env 文件，已中止（请先 git restore --staged）"
  exit 1
fi

if git diff --cached -U0 | grep -E '^\+' | grep -Ei "(auth_code|api[_-]?key|secret|password)[[:space:]]*[:=][[:space:]]*['\"][A-Za-z0-9_/-]{16,}['\"]" >/dev/null; then
  echo "❌ 暂存内容疑似包含硬编码密钥，已中止，请人工检查 git diff --cached"
  exit 1
fi

if git diff --cached --quiet; then
  echo "✅ 没有可提交的变更（未跟踪文件不在自动暂存范围内，请手动 git add）"
  exit 0
fi

git commit -m "feat: $TITLE"

echo "🚀 推送到 origin/main..."
git push origin main

echo "✅ 部署完成，Vercel 将自动构建"
