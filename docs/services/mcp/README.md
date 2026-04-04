# MCP 服务

## 概述

MCP (Model Context Protocol) 服务是 Claude Code 与外部工具和服务集成的核心组件。本文档详细介绍 MCP 的架构、服务器管理和工具集成。

## 目录结构

```
src/services/mcp/
├── index.ts           # 入口和主管理逻辑
├── Server.ts          # MCP 服务器类
├── types.ts           # 类型定义
├── protocol.ts        # 协议实现
├── utils.ts           # 工具函数
└── loading.ts         # 服务器加载
```

## MCP 核心概念

### 服务器

MCP 服务器是外部工具的宿主进程：

```typescript
interface MCPServer {
  name: string
  command: string
  args?: string[]
  env?: Record<string, string>
}
```

### 工具

MCP 工具是从服务器暴露的功能：

```typescript
interface MCPTool {
  name: string
  description: string
  inputSchema: object
}
```

## 服务器管理

### 启动服务器

```typescript
import { MCPServerManager } from './index.js'

const manager = new MCPServerManager()
await manager.startServer('my-server')
```

### 配置加载

从 `.mcp.json` 加载配置：

```json
{
  "servers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/path/to/dir"]
    }
  }
}
```

## 工具集成

### 注册工具

```typescript
import { createMCPTool } from './index.js'

const tool = createMCPTool({
  serverName: 'my-server',
  toolName: 'read_file',
  description: 'Read a file from the filesystem'
})
```

### 工具调用

```typescript
// 工具通过正常的 Claude Code 工具调用机制执行
const result = await mcpTool.execute({
  path: '/path/to/file'
})
```

## 协议详解

### JSON-RPC 消息

MCP 使用 JSON-RPC 2.0 协议：

```typescript
// 请求
{
  jsonrpc: '2.0',
  id: 1,
  method: 'tools/list',
  params: {}
}

// 响应
{
  jsonrpc: '2.0',
  id: 1,
  result: {
    tools: [...]
  }
}
```

### 能力协商

```typescript
// 初始化请求
{
  method: 'initialize',
  params: {
    protocolVersion: '2024-11-05',
    capabilities: {
      tools: {},
      resources: {}
    },
    clientInfo: {
      name: 'claude-code',
      version: '1.0.0'
    }
  }
}
```

## 生命周期

### 启动流程

```
1. 加载 .mcp.json 配置
2. 验证服务器命令
3. 启动子进程
4. 发送 initialize 请求
5. 协商能力
6. 发送 initialized 通知
7. 工具列表可用
```

### 关闭流程

```
1. 接收关闭信号
2. 通知服务器
3. 等待进程退出
4. 清理资源
```

## 安全考虑

### 批准机制

```typescript
// 首次使用需批准
import { MCPServerApproval } from './serverApproval.tsx'

// 用户批准后记住选择
```

### 权限控制

```typescript
// 限制可访问的目录
const server = {
  allowedDirectories: ['/project/a', '/project/b']
}
```

## 相关文件

| 文件 | 说明 |
|------|------|
| `src/services/mcp/index.ts` | 核心管理逻辑 |
| `src/tools/MCPTool/` | MCP 工具实现 |
| `src/components/mcp/` | MCP UI 组件 |
| `src/commands/mcp.ts` | MCP 命令 |
