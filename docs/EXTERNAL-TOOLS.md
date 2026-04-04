# 外部工具执行器文档

## 概述

`external_tools/executor.cjs` 是 Claude Code 的外部工具执行器，用于在 DeepSeek Provider 模式下执行文件系统操作。由于 DeepSeek 不支持工具调用，该模块提供了一种替代方案来获取文件系统上下文。

## 功能

- **文件列表**: 列出目录中的文件
- **文件读取**: 读取文件内容
- **Git 状态**: 执行 git status 命令
- **依赖检测**: 检测 package.json 依赖
- **Shell 命令**: 执行任意 shell 命令

## 工作原理

### 1. 命令检测

```javascript
detectAndExecute(userMessage) {
  // 检测用户消息中是否包含需要执行的命令
  // 列出文件 -> ls
  // 查看状态 -> git status
  // 读取文件 -> read/cat
}
```

### 2. 执行结果格式化

```javascript
formatResultsForPrompt(results) {
  // 将执行结果格式化为提示信息
  // 添加到用户消息前
}
```

## 集成方式

### 在 queryModelWithStreaming 中使用

```javascript
// src/services/api/claude.ts
if (isDeepSeekProvider()) {
  const { ExternalToolExecutor } = await import('../../../external_tools/executor.cjs')
  const executor = new ExternalToolExecutor()
  
  // 检测是否需要执行外部工具
  const fileKeywords = /列出|目录|文件|list|files|ls|git|status|package\.json|依赖|查看|read|cat/i
  if (fileKeywords.test(userContent)) {
    const results = await executor.detectAndExecute(userContent)
    
    if (results.length > 0) {
      // 格式化并注入结果
      const toolInstructions = '\n\n【重要】你没有任何工具可用...'
      const contextInjection = executor.formatResultsForPrompt(results) + toolInstructions
      
      messagesForAPI = [
        createUserMessage({ content: contextInjection, isMeta: true }),
        ...messagesForAPI
      ]
    }
  }
}
```

## 支持的命令

### 文件列表

| 关键词 | 执行命令 | 说明 |
|--------|---------|------|
| 列出目录 | `ls -la` | 列出当前目录文件 |
| list files | `ls` | 列出文件 |
| workspace | `ls workspace` | 列出 workspace 目录 |

### Git 状态

| 关键词 | 执行命令 | 说明 |
|--------|---------|------|
| git status | `git status` | 查看 Git 状态 |
| git diff | `git diff` | 查看变更 |
| git log | `git log --oneline -10` | 查看最近提交 |

### 文件读取

| 关键词 | 执行命令 | 说明 |
|--------|---------|------|
| read file | `cat filename` | 读取文件内容 |
| 查看文件 | `cat file` | 读取文件 |

### 依赖检测

| 关键词 | 执行命令 | 说明 |
|--------|---------|------|
| package.json | `cat package.json` | 读取依赖配置 |
| 依赖 | `cat package.json` | 查看依赖列表 |

## 安全考虑

1. **命令白名单**: 只执行预定义的安全命令
2. **路径限制**: 限制在项目目录内
3. **无工具可用**: 在注入上下文中明确告知模型无法使用工具

## 配置

通过环境变量配置：

```bash
# Git Bash 路径
export CLAUDE_CODE_GIT_BASH_PATH="D:\\software\\Git\\bin\\bash.exe"
```

## 未来扩展

- 添加更多文件操作（写入、创建、删除）
- 支持自定义命令注册
- 添加权限验证
