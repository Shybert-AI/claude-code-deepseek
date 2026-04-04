# API 服务层

## 概述

API 服务层是 Claude Code 的核心，负责与各种 LLM Provider（如 Anthropic、DeepSeek）通信。本文档详细介绍 API 架构、Provider 机制和流式响应处理。

## 目录结构

```
src/services/api/
├── claude.ts          # 核心 API 函数 (~200KB)
├── provider.ts        # Provider 选择逻辑
├── client.ts          # API 客户端
├── errors.ts          # 错误处理
├── logging.ts         # 日志记录
├── withRetry.ts       # 重试机制
├── promptCacheBreakDetection.ts # 提示缓存检测
└── vcr.ts             # 视频卡片录制（测试用）
```

## Provider 机制

### Provider 类型

```typescript
type APIProvider = 'anthropic' | 'deepseek' | 'bedrock'
```

### Provider 选择

在 `provider.ts` 中：

```typescript
import { isDeepSeekProvider, getAPIProvider } from './provider.js'

// 检查当前 Provider
if (isDeepSeekProvider()) {
  // 使用 DeepSeek
} else {
  // 使用 Anthropic
}
```

### DeepSeek 配置

```typescript
// 环境变量
DEEPSEEK_API_KEY=sk-xxx

// 模型名称
deepseek-chat
deepseek-coder
```

## 核心 API 函数

### queryModelWithStreaming

流式查询模型，返回异步生成器：

```typescript
import { queryModelWithStreaming } from './claude.js'

for await (const event of queryModelWithStreaming({
  messages,
  systemPrompt,
  thinkingConfig,
  tools,
  signal,
  options,
})) {
  if (event.type === 'assistant_message') {
    // 处理助手消息
    for (const block of event.message.content) {
      if (block.type === 'text') {
        console.log(block.text)
      }
    }
  }
}
```

### Options 配置

```typescript
interface Options {
  getToolPermissionContext: () => Promise<ToolPermissionContext>
  model: string
  toolChoice?: BetaToolChoiceTool | BetaToolChoiceAuto
  isNonInteractiveSession: boolean
  extraToolSchemas?: BetaToolUnion[]
  maxOutputTokensOverride?: number
  fallbackModel?: string
  querySource: QuerySource
  agents: AgentDefinition[]
  enablePromptCaching?: boolean
  temperatureOverride?: number
  effortValue?: EffortValue
  mcpTools: Tools
  // ... 更多选项
}
```

## 消息处理

### 创建用户消息

```typescript
import { createUserMessage, normalizeMessagesForAPI } from '../utils/messages.js'

const userMessage = createUserMessage('Hello, how are you?')

// 规范化消息
const messages = normalizeMessagesForAPI([userMessage], tools)
```

### 系统提示

```typescript
import { asSystemPrompt } from '../utils/systemPromptType.js'

const systemPrompt = asSystemPrompt([
  getAttributionHeader(fingerprint),
  getCLISyspromptPrefix({ isNonInteractive: true }),
  'You are Claude Code...'
])
```

## 事件类型

| 事件类型 | 说明 |
|---------|------|
| `system` | 系统消息 |
| `assistant_message` | 助手完整消息 |
| `assistant_message_start` | 助手消息开始 |
| `content_block_delta` | 内容块增量 |
| `content_block_stop` | 内容块结束 |
| `message_delta` | 消息增量 |
| `message_stop` | 消息结束 |
| `error` | 错误 |

## 错误处理

### API 错误类

```typescript
import { APIConnectionTimeoutError, APIError, APIUserAbortError } from '@anthropic-ai/sdk/error'

try {
  for await (const event of queryModelWithStreaming({ ... })) {
    // 处理
  }
} catch (error) {
  if (error instanceof APIConnectionTimeoutError) {
    // 连接超时
  } else if (error instanceof APIUserAbortError) {
    // 用户中止
  } else if (error instanceof APIError) {
    // API 错误
    console.log(error.status, error.message)
  }
}
```

### 重试机制

```typescript
import { withRetry } from './withRetry.js'

const result = await withRetry(
  () => apiCall(),
  { maxRetries: 3, model: 'claude-3-sonnet-20240229' }
)
```

## 工具权限

### 空权限上下文

```typescript
import { getEmptyToolPermissionContext } from '../../Tool.js'

const context = await getEmptyToolPermissionContext()
```

## 提示缓存

```typescript
import { getPromptCachingEnabled, getCacheControl } from './claude.js'

const enabled = getPromptCachingEnabled(model)
const cacheControl = getCacheControl({ scope: 'global', querySource: 'user' })
```

## 速率限制

```typescript
import { currentLimits, extractQuotaStatusFromError } from './claudeAiLimits.js'

// 检查限制
if (currentLimits.isUsingOverage) {
  // 已超出限制
}
```

## 相关文件

| 文件 | 说明 |
|------|------|
| `src/services/api/claude.ts` | 核心 API |
| `src/services/api/provider.ts` | Provider 选择 |
| `src/utils/messages.js` | 消息处理 |
| `src/utils/systemPromptType.js` | 系统提示 |
| `src/Tool.js` | 工具权限 |
