# 入口与启动流程

## 概述

本文档描述 Claude Code CLI 的启动流程、入口点以及初始化逻辑。

## 入口文件

### 1. main.tsx (主入口)

`main.tsx` 是 Claude Code 应用的主入口点，约 805KB，是最大的单个文件。

```typescript
// 简化流程
import { render } from 'react-dom'
import { App } from './App'

// 启动应用
render(<App />, document.getElementById('root'))
```

主要职责：
- React 根组件渲染
- 应用生命周期管理
- 全局状态初始化
- 错误边界设置

### 2. entry.ts

轻量级入口导出文件 (~580B)：

```typescript
export * from './main'
```

### 3. src/entrypoints/init.ts

初始化模块，负责应用启动时的核心配置：

```typescript
import { enableConfigs } from '../utils/config.js'

export async function init() {
  // 1. 启用配置系统
  enableConfigs()
  
  // 2. 初始化 GrowthBook 特性开关
  await initGrowthBook()
  
  // 3. 设置日志系统
  setupLogging()
  
  // 4. 初始化 MCP 管理器
  await initMCP()
  
  // 5. 其他初始化任务
  // ...
}
```

### 4. setup.ts

应用设置模块 (~20KB)：

```typescript
// 主要功能
- CLI 配置
- 主题设置
- 快捷键加载
- 插件加载
```

## 启动流程图

```
run.js
  ├── 参数解析
  │   ├── --config → config_server_final.cjs (Web UI)
  │   └── 其他 → 正常模式
  │
  └── 正常模式
      ├── bun run main.tsx
      │   ├── init() 初始化
      │   ├── 配置加载
      │   └── React 渲染
      │
      └── App 组件
          ├── 状态初始化
          ├── 加载用户设置
          ├── 注册快捷键
          └── 渲染主界面
              ├── Header
              ├── Messages
              ├── Input
              └── StatusLine
```

## 初始化详解

### 配置系统 (config.ts)

```typescript
import { enableConfigs, getOrCreateUserID, getGlobalConfig } from './utils/config.js'

// 必须在任何配置读取前调用
enableConfigs()

// 之后才能读取配置
const userId = getOrCreateUserID()
const config = getGlobalConfig()
```

### GrowthBook 特性开关

```typescript
import { initGrowthBook, getFeatureValue } from './services/analytics/growthbook.js'

// 异步初始化
await initGrowthBook()

// 获取特性值
const enabled = getFeatureValue('feature_name', defaultValue)
```

### MCP 管理器

```typescript
import { initMCP } from './services/mcp/index.js'

// 初始化 MCP 服务器
await initMCP()
```

## 命令行参数

```bash
# 正常对话模式
cc "你的问题"

# Web UI 配置模式
cc --config
cc -c

# 打印模式 (子进程使用)
cc --print "问题"

# 版本信息
cc --version

# 帮助
cc --help
```

## 相关文件

| 文件 | 说明 |
|------|------|
| `run.js` | 主入口脚本 |
| `src/main.tsx` | React 应用入口 |
| `src/entrypoints/init.ts` | 初始化逻辑 |
| `src/utils/config.ts` | 配置系统 |
| `src/setup.ts` | 应用设置 |
| `src/bootstrap/state.ts` | 状态引导 |
