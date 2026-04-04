# Claude Code 工具系统

## 概述

Claude Code 的工具系统是核心功能之一，允许 AI 执行各种操作如文件编辑、Shell 命令执行、搜索等。本文档详细介绍工具的架构和实现。

## 核心类型 (Tool.ts)

### Tool 接口

```typescript
interface Tool {
  name: string
  description: string
  input_schema: object
  isMcp?: boolean
  isRemote?: boolean
}
```

### ToolPermissionContext

```typescript
interface ToolPermissionContext {
  tool: Tool
  workingDirectory: string
  allMessages: Message[]
  messages: Message[]
  maxTokens: number
  diffs: Diff[]
  session: Session
  config: Config
  isPermissionPromptMode: boolean
}
```

## 工具目录结构

```
src/tools/
├── BashTool/          # Shell 命令执行
├── FileEditTool/      # 文件编辑
├── FileReadTool/      # 文件读取
├── FileWriteTool/     # 文件写入
├── GrepTool/          # 文本搜索
├── GlobTool/          # 文件 glob
├── MCPTool/           # MCP 工具
├── WebBrowserTool/    # 浏览器自动化
├── WebSearchTool/     # Web 搜索
├── WebFetchTool/      # Web 获取
├── TaskCreateTool/    # 任务创建
├── TaskListTool/      # 任务列表
├── WorkflowTool/      # 工作流
└── ... (60+ 工具目录)
```

## 工具执行流程

```
用户请求
    │
    ▼
┌─────────────────────┐
│  工具权限检查         │
│  canUseTool()        │
└─────────────────────┘
    │
    ▼
┌─────────────────────┐
│  工具选择           │
│  selectTool()       │
└─────────────────────┘
    │
    ▼
┌─────────────────────┐
│  权限提示           │
│  promptPermission() │
└─────────────────────┘
    │
    ▼
┌─────────────────────┐
│  执行工具           │
│  tool.execute()     │
└─────────────────────┘
    │
    ▼
┌─────────────────────┐
│  返回结果           │
│  formatResult()     │
└─────────────────────┘
```

## 常用工具

### BashTool (Shell 命令)

```typescript
// 执行 shell 命令
const result = await bash.execute({
  command: 'ls -la',
  description: 'List files'
})
```

### FileReadTool (文件读取)

```typescript
// 读取文件
const content = await fileRead.execute({
  file_path: '/path/to/file',
  limit: 1000,
  offset: 0
})
```

### FileEditTool (文件编辑)

```typescript
// 编辑文件
const result = await fileEdit.execute({
  path: '/path/to/file',
  oldString: 'old code',
  newString: 'new code'
})
```

### GrepTool (搜索)

```typescript
// 搜索文本
const results = await grep.execute({
  pattern: 'function.*',
  path: '/project',
  include: '*.ts'
})
```

### GlobTool (文件匹配)

```typescript
// 文件匹配
const files = await glob.execute({
  pattern: '**/*.ts',
  path: '/project'
})
```

## 工具注册

### 静态注册

```typescript
// 在 tools/index.ts 中注册
export const tools = [
  new BashTool(),
  new FileReadTool(),
  new FileEditTool(),
  // ...
]
```

### 动态注册

```typescript
// MCP 工具动态注册
import { registerMCPTool } from '../services/mcp/index.js'

registerMCPTool(serverName, mcpTool)
```

## 权限系统

### 权限级别

```typescript
enum ToolPermission {
  DENY = 'deny',
  ENABLE_FOR_THIS_TURN = 'enable_for_this_turn',
  ENABLE_FOR_SESSION = 'enable_for_session',
  ENABLE_ALWAYS = 'enable_always'
}
```

### 权限检查

```typescript
import { canUseTool } from '../hooks/useCanUseTool.tsx'

const canUse = await canUseTool('bash')
if (!canUse) {
  // 显示权限提示
}
```

## 工具开发

### 创建新工具

```typescript
import { Tool } from '../Tool.js'

class MyCustomTool extends Tool {
  name = 'my_tool'
  description = 'My custom tool description'
  
  input_schema = {
    type: 'object',
    properties: {
      param1: { type: 'string' }
    },
    required: ['param1']
  }
  
  async *execute(
    params: { param1: string },
    context: ToolPermissionContext
  ): AsyncGenerator<ToolResult> {
    // 执行逻辑
    yield { type: 'text', content: 'result' }
  }
}
```

## 相关文件

| 文件 | 说明 |
|------|------|
| `src/Tool.ts` | 工具基类 |
| `src/tools.ts` | 工具工具函数 |
| `src/query.ts` | 查询中的工具处理 |
| `src/hooks/useCanUseTool.tsx` | 权限检查 |
