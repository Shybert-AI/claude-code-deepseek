# 工具函数系统

## 概述

Claude Code 的 utils 目录包含约 150+ 个工具函数，是最大的目录之一。本文档介绍核心工具函数。

## 目录结构

```
src/utils/
├── ansiToPng.ts      # ANSI 转 PNG (214KB)
├── attachments.ts    # 附件处理 (127KB)
├── api.ts            # API 工具
├── auth.ts           # 认证 (65KB)
├── claudemd.ts       # CLAUDE.md (46KB)
├── Cursor.ts         # 光标管理 (46KB)
├── Shell.ts          # Shell 工具
├── analyzeContext.ts # 上下文分析
├── messages.ts       # 消息处理
├── systemPromptType.js # 系统提示类型
├── config.ts         # 配置管理
├── model/            # 模型相关
├── plugins/          # 插件工具
├── teleport/         # 远程传送
├── deepLink/         # 深度链接
├── filePersistence/  # 文件持久化
├── task/             # 任务工具
├── telemetry/        # 遥测
├── computerUse/      # 计算机使用
└── ... (100+ more)
```

## 核心工具

### config.ts

配置管理系统：

```typescript
import { 
  enableConfigs, 
  getOrCreateUserID, 
  getGlobalConfig,
  updateConfig 
} from './config.js'

// 启用配置（必须在读取前调用）
enableConfigs()

// 获取用户 ID
const userId = getOrCreateUserID()

// 获取全局配置
const config = getGlobalConfig()

// 更新配置
updateConfig({ theme: 'dark' })
```

### messages.ts

消息处理：

```typescript
import { 
  createUserMessage,
  createAssistantMessage,
  normalizeMessagesForAPI,
  ensureToolResultPairing 
} from './messages.js'

// 创建用户消息
const userMsg = createUserMessage('Hello')

// 创建助手消息
const assistantMsg = createAssistantMessage('Hi there!')

// 规范化消息
const normalized = normalizeMessagesForAPI(messages, tools)
```

### systemPromptType.js

系统提示处理：

```typescript
import { asSystemPrompt, type SystemPrompt } from './systemPromptType.js'

// 创建系统提示
const systemPrompt = asSystemPrompt([
  'You are Claude Code',
  'A helpful AI assistant'
])
```

### auth.ts (65KB)

认证和授权：

```typescript
import { 
  isClaudeAISubscriber,
  getOauthAccountInfo,
  verifyApiKey 
} from './auth.ts'

// 检查订阅状态
const isSubscriber = await isClaudeAISubscriber()

// 获取 OAuth 信息
const oauthInfo = getOauthAccountInfo()

// 验证 API 密钥
const isValid = await verifyApiKey(apiKey)
```

### claudemd.ts (46KB)

CLAUDE.md 文件处理：

```typescript
import { loadClaudeMd, saveClaudeMd } from './claudemd.ts'

// 加载 CLAUDE.md
const content = await loadClaudeMd('/project')

// 保存 CLAUDE.md
await saveClaudeMd('/project', content)
```

### Cursor.ts (46KB)

终端光标管理：

```typescript
import { Cursor } from './Cursor.ts'

// 隐藏光标
Cursor.hide()

// 显示光标
Cursor.show()

// 移动光标
Cursor.moveTo(10, 5)

// 保存/恢复位置
const pos = Cursor.save()
Cursor.restore(pos)
```

## 文件操作

### attachments.ts (127KB)

附件处理：

```typescript
import { 
  addAttachment,
  getAttachment,
  removeAttachment 
} from './attachments.ts'

// 添加附件
const attachment = await addAttachment({
  path: '/path/to/file',
  type: 'image'
})

// 获取附件
const data = await getAttachment(attachment.id)
```

### filePersistence.ts

文件持久化：

```typescript
import { 
  saveToFile,
  loadFromFile,
  watchFile 
} from './filePersistence.ts'

// 保存到文件
await saveToFile('/path/data.json', { key: 'value' })

// 从文件加载
const data = await loadFromFile('/path/data.json')

// 监视文件变化
watchFile('/path/data.json', () => {
  console.log('File changed')
})
```

## API 工具

### api.ts

```typescript
import { 
  captureAPIRequest,
  logError,
  logAPISuccessAndDuration 
} from './api.ts'

// 捕获 API 请求
captureAPIRequest({ model, tokens })

// API 成功日志
logAPISuccessAndDuration({ model, duration, usage })
```

### model/

```typescript
import { 
  getDefaultSonnetModel,
  getDefaultOpusModel,
  getSmallFastModel,
  normalizeModelStringForAPI 
} from './model/model.js'

// 获取默认模型
const sonnet = getDefaultSonnetModel()
const opus = getDefaultOpusModel()
const haiku = getSmallFastModel()
```

## 网络工具

### deepLink.ts

深度链接处理：

```typescript
import { handleDeepLink } from './deepLink.ts'

// 处理深度链接
await handleDeepLink('claude://chat?message=hello')
```

### upstreamproxy.ts

上游代理：

```typescript
import { createProxy, useProxy } from '../upstreamproxy/index.ts'

// 创建代理
const proxy = createProxy({
  target: 'https://api.anthropic.com',
  auth: 'api-key'
})
```

## 调试工具

### debug.ts

```typescript
import { logForDebugging } from './debug.ts'

// 调试日志
logForDebugging('Message', { level: 'info' })
```

### diagLogs.ts

诊断日志：

```typescript
import { logForDiagnosticsNoPII } from './diagLogs.ts'

// 诊断日志（无 PII）
logForDiagnosticsNoPII('error', 'error_code')
```

## 相关文件

| 文件 | 说明 |
|------|------|
| `src/utils/config.ts` | 配置管理 |
| `src/utils/messages.ts` | 消息处理 |
| `src/services/api/` | API 服务 |
| `src/types/` | 类型定义 |
