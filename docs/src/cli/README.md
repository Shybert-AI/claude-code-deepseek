# CLI 实现

## 概述

CLI 模块负责 Claude Code 的命令行界面实现，包括输出打印、输入处理和各种命令处理程序。

## 目录结构

```
src/cli/
├── print.ts           # 输出打印 (212KB)
├── structuredIO.ts    # 结构化 I/O (28KB)
├── update.ts          # 自动更新
├── remoteIO.ts        # 远程 I/O
├── usage.ts           # 使用统计
├── welcome.ts         # 欢迎信息
├── handlers/          # 命令处理器
│   ├── auth.ts        # 认证处理
│   ├── mcp.ts        # MCP 处理
│   ├── plugins.ts    # 插件处理
│   ├── agents.ts     # Agent 处理
│   ├── autoMode.ts   # 自动模式
│   └── util.ts       # 工具函数
└── transports/       # 传输层
    ├── index.ts      # 传输接口
    ├── WebSocket.ts  # WebSocket
    ├── SSE.ts       # Server-Sent Events
    ├── Hybrid.ts     # 混合模式
    └── CCR.ts       # CCR 客户端
```

## 输出系统

### print.ts (212KB)

核心打印模块，处理所有终端输出：

```typescript
import { print, println, printError } from './print.js'

// 普通输出
print('Hello')

// 带换行
println('World')

// 错误输出
printError('Something went wrong')

// 带样式
printHighlight('Important text')
printDim('Subtle text')
```

### 样式类型

```typescript
enum PrintStyle {
  NORMAL = 'normal',
  DIM = 'dim',
  BOLD = 'bold',
  ITALIC = 'italic',
  UNDERLINE = 'underline',
  STRIKETHROUGH = 'strikethrough',
  
  // 颜色
  RED = 'red',
  GREEN = 'green',
  BLUE = 'blue',
  YELLOW = 'yellow',
  CYAN = 'cyan',
  MAGENTA = 'magenta',
  
  // 背景
  BG_RED = 'bgRed',
  BG_GREEN = 'bgGreen',
  // ...
}
```

### ANSI 颜色代码

```typescript
// 前景色
print('\x1b[31mRed text\x1b[0m')

// 背景色
print('\x1b[41mRed background\x1b[0m')

// 组合
print('\x1b[1;32mBold green\x1b[0m')
```

## 结构化 I/O

### structuredIO.ts

处理用户输入输出流：

```typescript
import { StructuredIO, createIOContext } from './structuredIO.js'

const io = new StructuredIO()

// 读取输入
const input = await io.readLine()

// 读取密码（不显示）
const password = await io.readPassword()

// 多行输入
const multiline = await io.readMultiline()
```

### InputHandler

```typescript
interface InputHandler {
  onData: (data: string) => void
  onLine: (line: string) => void
  onClose: () => void
  onError: (error: Error) => void
}
```

## 命令处理

### 处理器注册

```typescript
// 注册新命令
registerCommandHandler('my_command', async (args) => {
  // 处理逻辑
  return { result: 'success' }
})
```

### 认证处理

```typescript
import { handleAuthCommand } from './handlers/auth.js'

// 登录
await handleAuthCommand(['login'])

// 登出
await handleAuthCommand(['logout'])

// 状态
await handleAuthCommand(['status'])
```

### MCP 处理

```typescript
import { handleMCPCommand } from './handlers/mcp.js'

// 添加服务器
await handleMCPCommand(['add', 'server-name', 'command'])

// 列出服务器
await handleMCPCommand(['list'])

// 移除服务器
await handleMCPCommand(['remove', 'server-name'])
```

## 传输层

### WebSocket 传输

```typescript
import { WebSocketTransport } from './transports/WebSocket.js'

const transport = new WebSocketTransport({
  url: 'ws://localhost:3456',
  reconnect: true,
  maxRetries: 3
})

transport.on('message', (msg) => handleMessage(msg))
transport.on('error', (err) => handleError(err))
```

### SSE 传输

```typescript
import { SSETransport } from './transports/SSE.js'

// Server-Sent Events 用于接收服务器推送
const transport = new SSETransport({
  url: 'http://localhost:3456/events',
  method: 'GET'
})
```

### 混合模式

```typescript
import { HybridTransport } from './transports/Hybrid.js'

// WebSocket 下行 + HTTP 上行
const transport = new HybridTransport({
  wsUrl: 'ws://localhost:3456',
  httpUrl: 'http://localhost:3456/api'
})
```

## 自动更新

### update.ts

```typescript
import { checkForUpdates, installUpdate } from './update.js'

// 检查更新
const update = await checkForUpdates()
if (update.available) {
  console.log(`Version ${update.version} available`)
  
  // 安装更新
  await installUpdate()
}
```

## 相关文件

| 文件 | 说明 |
|------|------|
| `src/cli/print.ts` | 输出打印 |
| `src/cli/structuredIO.ts` | 结构化 I/O |
| `src/ink/` | 终端渲染 |
| `src/components/StatusLine.tsx` | 状态栏 |
