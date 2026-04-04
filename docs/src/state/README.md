# 状态管理系统

## 概述

Claude Code 使用 Redux 模式的状态管理系统管理应用状态。

## 目录结构

```
src/state/
├── AppState.tsx       # 应用状态组件
├── AppStateStore.ts   # 状态存储
├── store.ts           # Redux store
├── selectors.ts       # 状态选择器
├── onChangeAppState.ts # 状态变更处理
└── reducers/          # Reducers
```

## 核心概念

### AppState

```typescript
interface AppState {
  // 会话
  sessions: Session[]
  activeSessionId: string | null
  
  // 消息
  messages: Message[]
  pendingResponse: boolean
  
  // 模型
  model: string
  modelDisplayName: string
  
  // UI 状态
  theme: 'light' | 'dark'
  fontSize: number
  showSidebar: boolean
  
  // 工具状态
  availableTools: Tool[]
  toolPermissions: Record<string, ToolPermission>
  
  // MCP
  mcpServers: MCPServer[]
  mcpTools: Tool[]
  
  // 设置
  settings: UserSettings
}
```

### Store

```typescript
import { store } from './store.ts'

// 获取状态
const state = store.getState()

// 分发 action
store.dispatch({
  type: 'ADD_MESSAGE',
  payload: { message: newMessage }
})

// 订阅状态变化
store.subscribe(() => {
  console.log('State changed:', store.getState())
})
```

### Selectors

```typescript
import { 
  selectActiveSession,
  selectMessages,
  selectModel,
  selectSettings 
} from './selectors.ts'

// 选择器
const messages = selectMessages(state)
const model = selectModel(state)
```

## 状态更新

### Messages

```typescript
// 添加消息
store.dispatch(addMessage(message))

// 更新消息
store.dispatch(updateMessage({ id, content }))

// 删除消息
store.dispatch(deleteMessage(id))
```

### Sessions

```typescript
// 创建会话
store.dispatch(createSession({ id, name }))

// 切换会话
store.dispatch(setActiveSession(sessionId))

// 结束会话
store.dispatch(endSession(sessionId))
```

## 相关文件

| 文件 | 说明 |
|------|------|
| `src/state/store.ts` | Redux store |
| `src/hooks/useSettings.ts` | 设置 Hook |
| `src/context/` | React Context |
