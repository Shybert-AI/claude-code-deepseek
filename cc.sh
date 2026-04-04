#!/bin/bash
# Claude Code CLI - Linux/Mac/Git Bash 入口
# 配置文件: .env

# 加载 .env 配置文件
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ENV_FILE="$SCRIPT_DIR/.env"

if [ -f "$ENV_FILE" ]; then
  while IFS='=' read -r key value; do
    # 跳过注释和空行
    [[ "$key" =~ ^# ]] && continue
    [[ -z "$key" ]] && continue
    
    # 去除首尾空格
    key=$(echo "$key" | xargs)
    value=$(echo "$value" | xargs)
    
    # 如果环境变量未设置，则设置
    if [ -z "${!key}" ]; then
      export "$key=$value"
    fi
  done < "$ENV_FILE"
fi

exec bun run "$(dirname "$0")/run.js" "$@"
