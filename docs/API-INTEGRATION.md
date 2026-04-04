# Claude Code Web UI API 集成指南

## 概述

本文档详细说明 Web UI 后端如何与 Claude Code 核心 API 进行集成，包括初始化流程、API 调用方式和数据格式。

## 初始化流程

### 1. 环境准备

```javascript
// 设置必要的环境变量
process.env.DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY || 'sk-xxx'
process.env.CLAUDE_CODE_GIT_BASH_PATH = 'D:\\software\\Git\\bin\\bash.exe'
```

### 2. 模块导入

```javascript
const { init } = await import('../src/entrypoints/init.js')
const { queryModelWithStreaming } = await import('../src/services/api/claude.js')
const { createUserMessage, normalizeMessagesForAPI } = await import('../src/utils/messages.js')
const { asSystemPrompt } = await import('../src/utils/systemPromptType.js')
const { getEmptyToolPermissionContext } = await import('../src/Tool.js')
```

### 3. 调用 init()

```javascript
await init()
```

`init()` 函数会：
- 调用 `enableConfigs()` 启用配置系统
- 初始化 GrowthBook 特性开关
- 设置日志系统
- 初始化 MCP 管理器

## API 调用流程

### 消息构建

```javascript
// 创建用户消息
const userMessage = createUserMessage(message)

// 规范化消息格式
const messages = normalizeMessagesForAPI([userMessage], tools)

// 创建系统提示
const systemPrompt = asSystemPrompt('You are Claude Code, a helpful AI assistant.')
```

### 选项配置

```javascript
const options = {
  // 获取工具权限上下文
  async getToolPermissionContext() {
    return getEmptyToolPermissionContext()
  },
  
  // 模型选择 (DeepSeek)
  model: 'deepseek-chat',
  
  // 工具选择 (自动/手动)
  toolChoice: undefined,
  
  // 非交互式会话
  isNonInteractiveSession: true,
  
  // 额外工具模式
  extraToolSchemas: undefined,
  
  // 最大输出 tokens
  maxOutputTokensOverride: 1000,
  
  // 回退模型
  fallbackModel: undefined,
  
  // 流式回退回调
  onStreamingFallback: undefined,
  
  // 查询来源
  querySource: 'user',
  
  // 智能体定义
  agents: [],
  
  // 允许的智能体类型
  allowedAgentTypes: undefined,
  
  // 是否追加系统提示
  hasAppendSystemPrompt: false,
  
  // 自定义 fetch
  fetchOverride: undefined,
  
  // 启用提示缓存
  enablePromptCaching: undefined,
  
  // 跳过缓存写入
  skipCacheWrite: undefined,
  
  // 温度参数
  temperatureOverride: 0.7,
  
  // 努力值
  effortValue: undefined,
  
  // MCP 工具
  mcpTools: [],
  
  // 是否有待处理的 MCP 服务器
  hasPendingMcpServers: false,
  
  // 查询跟踪
  queryTracking: undefined,
  
  // 智能体 ID
  agentId: undefined,
  
  // 输出格式
  outputFormat: undefined,
  
  // 快速模式
  fastMode: undefined,
  
  // 顾问模型
  advisorModel: undefined,
  
  // 通知回调
  addNotification: undefined,
  
  // 任务预算
  taskBudget: undefined,
}
```

### 思考配置

```javascript
const thinkingConfig = { type: 'disabled' }
// 或
const thinkingConfig = { type: 'enabled', budget: 1024 }
```

### 执行查询

```javascript
const thinkingConfig = { type: 'disabled' }
const tools = []

for await (const event of queryModelWithStreaming({
  messages,
  systemPrompt,
  thinkingConfig,
  tools,
  signal,
  options,
})) {
  // 处理事件
  if (event.type === 'assistant_message') {
    for (const block of event.message.content) {
      if (block.type === 'text') {
        // 输出文本
      }
    }
  }
}
```

## 事件类型

`queryModelWithStreaming` 会产生以下类型的事件：

| 事件类型 | 说明 |
|---------|------|
| `system` | 系统消息事件 |
| `assistant_message` | 助手消息事件 |
| `assistant_message_start` | 助手消息开始 |
| `content_block_delta` | 内容块增量更新 |
| `content_block_stop` | 内容块结束 |
| `message_delta` | 消息增量更新 |
| `message_stop` | 消息结束 |
| `error` | 错误事件 |

### 事件结构

```typescript
// assistant_message 事件
{
  type: 'assistant_message',
  message: {
    id: 'msg_xxx',
    type: 'message',
    role: 'assistant',
    content: [
      { type: 'text', text: 'Hello!' },
      { type: 'tool_use', id: 'toolu_xxx', name: 'Read', input: {...} }
    ],
    model: 'deepseek-chat',
    stop_reason: 'end_turn',
    usage: { input_tokens: 100, output_tokens: 50 }
  }
}

// content_block_delta 事件
{
  type: 'content_block_delta',
  delta: {
    type: 'text_delta',
    text: 'Hello'
  },
  index: 0
}
```

## 消息类型

### UserMessage

```typescript
{
  type: 'user',
  message: {
    content: '用户消息内容' | [
      { type: 'text', text: '文本内容' },
      { type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'xxx' } }
    ],
    id: 'msg_xxx',
    isMeta: false
  }
}
```

### AssistantMessage

```typescript
{
  type: 'assistant',
  message: {
    content: [
      { type: 'text', text: '回复内容' },
      { type: 'tool_use', name: 'ToolName', input: {...}, id: 'xxx' }
    ],
    id: 'msg_xxx',
    model: 'deepseek-chat',
    stop_reason: 'end_turn',
    usage: { input_tokens: 100, output_tokens: 50 }
  },
  requestId: 'req_xxx'
}
```

## 流式响应处理

### ReadableStream 实现

```javascript
async function chatStream(message) {
  return new ReadableStream({
    start: async (controller) => {
      let isClosed = false
      
      const safeEnqueue = (text) => {
        if (!isClosed) {
          try {
            controller.enqueue(new TextEncoder().encode(text))
          } catch (err) {
            isClosed = true
          }
        }
      }
      
      const safeClose = () => {
        if (!isClosed) {
          controller.close()
          isClosed = true
        }
      }
      
      try {
        // API 调用
        for await (const event of queryModelWithStreaming({ ... })) {
          if (event.type === 'assistant_message') {
            for (const block of event.message.content) {
              if (block.type === 'text') {
                safeEnqueue(block.text)
              }
            }
          }
        }
        safeClose()
      } catch (error) {
        safeEnqueue(`Error: ${error.message}`)
        safeClose()
      }
    }
  })
}
```

### 前端消费

```javascript
const response = await fetch('/api/chat-stream', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ message: 'Hello' })
})

const reader = response.body.getReader()
const decoder = new TextDecoder()

while (true) {
  const { done, value } = await reader.read()
  if (done) break
  console.log(decoder.decode(value))
}
```

## 错误处理

### API 错误

```javascript
try {
  for await (const event of queryModelWithStreaming({ ... })) {
    // 处理
  }
} catch (error) {
  if (error.name === 'APIConnectionTimeoutError') {
    // 连接超时
  } else if (error.name === 'APIError') {
    // API 错误 - 检查错误类型
    if (error.status === 401) {
      // API 密钥无效
    } else if (error.status === 429) {
      // 速率限制
    }
  }
}
```

### 回退机制

```javascript
try {
  // 尝试直接 API 调用
  for await (const event of queryModelWithStreaming({ ... })) {
    // 处理
  }
} catch (error) {
  // 回退到子进程方式
  await fallbackToChildProcess(message, safeEnqueue, safeClose)
}
```

子进程回退：

```javascript
async function fallbackToChildProcess(message, safeEnqueue, safeClose) {
  const { spawn } = require('child_process')
  
  const child = spawn('bun', ['run', 'run.js', '--print', message], {
    env: {
      ...process.env,
      DEEPSEEK_API_KEY: process.env.DEEPSEEK_API_KEY,
      CLAUDE_CODE_USER_PROMPT: message
    },
    stdio: ['pipe', 'pipe', 'pipe']
  })
  
  child.stdout.on('data', (data) => {
    safeEnqueue(data.toString('utf-8'))
  })
  
  child.on('close', (code) => {
    safeClose()
  })
}
```

## Provider 配置

### DeepSeek Provider

在 `src/services/api/provider.ts` 中配置：

```javascript
// 使用 DeepSeek
const provider = isDeepSeekProvider() ? 'deepseek' : 'anthropic'
```

DeepSeek 特定处理：

```javascript
if (isDeepSeekProvider()) {
  // DeepSeek 不支持工具
  // 注入外部工具执行结果
  const { ExternalToolExecutor } = await import('../../../external_tools/executor.cjs')
  const results = await executor.detectAndExecute(userContent)
  
  if (results.length > 0) {
    messagesForAPI = [
      createUserMessage({
        content: formatResultsForPrompt(results),
        isMeta: true
      }),
      ...messagesForAPI
    ]
  }
}
```

## 工具权限上下文

### 获取空上下文

```javascript
const { getEmptyToolPermissionContext } = await import('../src/Tool.js')

const context = {
  tool: {
    name: 'ToolName',
    description: 'Tool description',
    input_schema: {...}
  },
  workingDirectory: '/path/to/dir',
  allMessages: [...],
  messages: [...],
  maxTokens: 4096,
  diffs: [],
  session: {...},
  config: {...},
  isPermissionPromptMode: false
}
```

## 性能考虑

### 1. 提示缓存

```javascript
const enablePromptCaching = getPromptCachingEnabled(options.model)
```

### 2. 快速模式

```javascript
const isFastMode = isFastModeEnabled() && isFastModeSupportedByModel(options.model)
```

### 3. 超时配置

```javascript
// 非流式回退超时
const fallbackTimeoutMs = isEnvTruthy(process.env.CLAUDE_CODE_REMOTE) 
  ? 120_000 
  : 300_000
```

## 监控和日志

### API 日志

```javascript
import { logAPIQuery, logAPISuccessAndDuration } from './logging.js'

logAPIQuery({ model, messages, systemPrompt })
// ... API 调用 ...
logAPISuccessAndDuration({ model, duration, usage })
```

### 事件追踪

```javascript
import { startLLMRequestSpan } from '../../utils/telemetry/sessionTracing.js'

const span = startLLMRequestSpan({ model, querySource })
// ... 处理 ...
span.end()
```
