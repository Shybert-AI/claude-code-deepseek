# React Hooks 系统

## 概述

Claude Code 使用约 80 个自定义 React Hooks 管理状态和交互。本文档介绍核心 hooks。

## 目录结构

```
src/hooks/
├── useReplBridge.tsx       # REPL 桥接 (115KB)
├── useVoiceIntegration.tsx # 语音集成 (99KB)
├── useVoice.ts             # 语音处理 (45KB)
├── useTypeahead.tsx        # 自动补全 (212KB)
├── useVirtualScroll.ts     # 虚拟滚动 (35KB)
├── useGlobalKeybindings.tsx # 全局快捷键 (31KB)
├── useInboxPoller.ts       # 收件箱轮询 (34KB)
├── useCanUseTool.tsx       # 工具权限检查 (40KB)
├── useArrowKeyHistory.tsx  # 历史导航 (34KB)
├── useIDEIntegration.tsx   # IDE 集成
├── useRemoteSession.ts     # 远程会话
├── useMainLoopModel.ts     # 主循环模型
├── useSettings.ts          # 设置管理
├── useSessionBackgrounding.ts # 后台会话
├── useVoiceEnabled.ts      # 语音启用
├── usePasteHandler.ts      # 粘贴处理
├── useVirtualScroll.ts     # 虚拟滚动
├── useTimeout.ts           # 超时处理
├── useTurnDiffs.ts         # Turn 差异
├── useTasksV2.ts          # 任务管理
└── ... (60+ more hooks)
```

## 核心 Hooks

### useReplBridge.tsx (115KB)

管理 REPL 桥接连接：

```typescript
import { useReplBridge } from '../hooks/useReplBridge.tsx'

const { 
  connect, 
  disconnect, 
  sendMessage, 
  session 
} = useReplBridge()

// 连接
await connect('ws://localhost:3456')

// 发送消息
await sendMessage({ type: 'user_message', content: 'Hello' })
```

### useTypeahead.tsx (212KB)

自动补全和命令提示：

```typescript
import { useTypeahead } from '../hooks/useTypeahead.tsx'

const {
  suggestions,
  selectedIndex,
  onKeyDown,
  onChange,
  showSuggestions
} = useTypeahead({
  items: allCommands,
  filter: inputValue,
  maxSuggestions: 10
})
```

### useCanUseTool.tsx (40KB)

工具权限检查：

```typescript
import { useCanUseTool } from '../hooks/useCanUseTool.tsx'

const canUse = useCanUseTool('bash')
// canUse: 'yes' | 'no' | 'unknown' | 'pending'

if (canUse === 'yes') {
  // 执行工具
}
```

### useGlobalKeybindings.tsx (31KB)

全局快捷键处理：

```typescript
import { useGlobalKeybindings } from '../hooks/useGlobalKeybindings.tsx'

useGlobalKeybindings([
  {
    key: 'ctrl+c',
    action: 'cancel',
    handler: handleCancel
  },
  {
    key: 'ctrl+l',
    action: 'clear',
    handler: handleClear
  }
])
```

### useVirtualScroll.ts (35KB)

虚拟滚动列表：

```typescript
import { useVirtualScroll } from '../hooks/useVirtualScroll.tsx'

const {
  containerRef,
  visibleItems,
  totalHeight,
  scrollTo
} = useVirtualScroll({
  items: longList,
  itemHeight: 50,
  overscan: 5
})
```

## 状态管理 Hooks

### useSettings.ts

设置管理：

```typescript
import { useSettings } from '../hooks/useSettings.tsx'

const { settings, updateSetting, resetSettings } = useSettings()

// 更新设置
updateSetting('theme', 'dark')
updateSetting('model', 'claude-3-sonnet-20240229')
```

### useSessionBackgrounding.ts

后台会话：

```typescript
import { useSessionBackgrounding } from '../hooks/useSessionBackgrounding.tsx'

const { 
  sessions, 
  bringToForeground, 
  sendToBackground 
} = useSessionBackgrounding()
```

## 远程会话 Hooks

### useRemoteSession.ts

远程会话管理：

```typescript
import { useRemoteSession } from '../hooks/useRemoteSession.tsx'

const {
  connect,
  disconnect,
  sendInput,
  sessionState
} = useRemoteSession({
  url: 'ws://remote-host:3456',
  auth: { token }
})
```

### useIDEIntegration.tsx

IDE 集成：

```typescript
import { useIDEIntegration } from '../hooks/useIDEIntegration.tsx'

const {
  openFile,
  openTerminal,
  showNotification,
  getSelection
} = useIDEIntegration()
```

## 工具 Hooks

### useMergedTools.ts

合并工具列表：

```typescript
import { useMergedTools } from '../hooks/useMergedTools.tsx'

const { tools, refreshTools } = useMergedTools()

// 工具列表自动更新
for (const tool of tools) {
  console.log(tool.name)
}
```

### useMergedCommands.ts

合并命令列表：

```typescript
import { useMergedCommands } from '../hooks/useMergedCommands.tsx'

const { commands } = useMergedCommands()
```

## 语音 Hooks

### useVoice.ts (45KB)

语音处理：

```typescript
import { useVoice } from '../hooks/useVoice.tsx'

const {
  isListening,
  transcript,
  startListening,
  stopListening
} = useVoice()
```

### useVoiceIntegration.tsx (99KB)

语音集成：

```typescript
import { useVoiceIntegration } from '../hooks/useVoiceIntegration.tsx'

const {
  voiceEnabled,
  voiceInput,
  processVoiceCommand
} = useVoiceIntegration()
```

## 自定义 Hook 开发

### 创建新 Hook

```typescript
import { useState, useEffect, useCallback } from 'react'

function useMyFeature(options) {
  const [state, setState] = useState(initialState)
  
  const myMethod = useCallback((param) => {
    // 实现
  }, [dependency])
  
  useEffect(() => {
    // 副作用
  }, [dependency])
  
  return { state, myMethod }
}
```

## 相关文件

| 文件 | 说明 |
|------|------|
| `src/components/` | UI 组件 |
| `src/context/` | React Context |
| `src/state/` | 应用状态 |
| `src/keybindings/` | 键盘绑定 |
