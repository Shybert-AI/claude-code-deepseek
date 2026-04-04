# REPL 桥接系统

## 概述

桥接系统是 Claude Code 的核心功能之一，允许用户通过 WebSocket 连接到远程 Claude Code 实例，实现远程会话管理。

## 目录结构

```
src/bridge/
├── bridgeMain.ts       # 主桥接逻辑 (115KB)
├── replBridge.ts       # REPL 桥接 (100KB)
├── remoteBridgeCore.ts # 远程桥接核心 (39KB)
├── bridgeMessaging.ts  # 消息处理 (15KB)
├── bridgeUI.ts         # 桥接 UI (16KB)
├── initReplBridge.ts   # 桥接初始化 (23KB)
├── sessionRunner.ts    # 会话运行 (18KB)
├── createSession.ts    # 会话创建 (12KB)
├── sessionState.ts     # 会话状态
├── types.ts           # 类型定义
├── permissions.ts      # 权限管理
├── jwt.ts             # JWT 认证
├── transport.ts        # 传输层
├── transportWebSocket.ts # WebSocket 传输
├── transportSSE.ts    # SSE 传输
└── transportHybrid.ts # 混合传输
```

## 核心概念

### 桥接模式

```typescript
// 本地模式 - 正常本地会话
// 桥接模式 - 远程连接
enum BridgeMode {
  LOCAL = 'local',
  BRIDGE = 'bridge',
  REMOTE = 'remote'
}
```

### 会话

```typescript
interface BridgeSession {
  id: string
  mode: BridgeMode
  transport: Transport
  connectionState: ConnectionState
  messages: Message[]
  createdAt: Date
}
```

## 连接流程

```
客户端 (cc --remote)
    │
    ▼
┌─────────────────────┐
│  建立 WebSocket     │
│  ws://host:port     │
└─────────────────────┘
    │
    ▼
┌─────────────────────┐
│  JWT 认证           │
│  验证 token         │
└─────────────────────┘
    │
    ▼
┌─────────────────────┐
│  握手协议           │
│  初始化连接         │
└─────────────────────┘
    │
    ▼
┌─────────────────────┐
│  消息隧道           │
│  双向消息传递       │
└─────────────────────┘
```

## 传输层

### WebSocket 传输

```typescript
import { WebSocketTransport } from './transportWebSocket.js'

const transport = new WebSocketTransport({
  url: 'ws://localhost:3456',
  protocols: ['v1']
})
```

### SSE 传输

```typescript
import { SSETransport } from './transportSSE.js'

// 单向连接 + POST 上行
const transport = new SSETransport({
  url: 'http://localhost:3456/events'
})
```

### 混合传输

```typescript
import { HybridTransport } from './transportHybrid.js'

// WebSocket 下行 + SSE 上行
const transport = new HybridTransport({
  wsUrl: 'ws://localhost:3456',
  sseUrl: 'http://localhost:3456/events'
})
```

## 消息协议

### 消息类型

```typescript
enum MessageType {
  // 控制消息
  HELLO = 'hello',
  READY = 'ready',
  ERROR = 'error',
  
  // 数据消息
  USER_MESSAGE = 'user_message',
  ASSISTANT_MESSAGE = 'assistant_message',
  TOOL_CALL = 'tool_call',
  TOOL_RESULT = 'tool_result',
  
  // 状态消息
  STATE_UPDATE = 'state_update',
  TOKEN_UPDATE = 'token_update'
}
```

### 消息格式

```typescript
interface BridgeMessage {
  type: MessageType
  id?: string
  payload: unknown
  timestamp: number
}
```

## 会话管理

### 创建远程会话

```typescript
import { createSession } from './createSession.js'

const session = await createSession({
  mode: 'bridge',
  transport: 'websocket',
  auth: { token: 'jwt-token' }
})
```

### 运行会话

```typescript
import { sessionRunner } from './sessionRunner.js'

await sessionRunner.run(session, {
  onMessage: (msg) => console.log(msg),
  onError: (err) => console.error(err)
})
```

## 安全

### JWT 认证

```typescript
import { createJWT, verifyJWT } from './jwt.js'

// 服务端创建
const token = createJWT({ sessionId, expiresIn: '24h' })

// 客户端验证
const payload = verifyJWT(token)
```

### 权限控制

```typescript
import { checkPermission } from './permissions.js'

const allowed = await checkPermission({
  session: currentSession,
  action: 'execute_tool',
  tool: 'bash'
})
```

## 相关文件

| 文件 | 说明 |
|------|------|
| `src/bridge/bridgeMain.ts` | 主桥接逻辑 |
| `src/server/server.ts` | 服务器实现 |
| `src/remote/SessionsWebSocket.ts` | WebSocket 管理 |
| `src/cli/transports/` | 传输层实现 |
