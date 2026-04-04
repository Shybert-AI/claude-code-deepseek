# Claude Code Web UI 集成技术文档

## 项目概述

本文档描述了将用户现有的 Web UI 系统（`external_tools/ui`）集成到 Claude Code CLI 的技术实现。该集成允许通过 `cc --config` 命令启动一个 Web 界面，实现配置管理、文件浏览和聊天功能。

## 目标

1. 提供 Web 界面的配置和聊天入口（通过 `cc --config`）
2. 让 Web UI 的后端调用 Claude Code 的实际系统（如 `queryModelWithStreaming`）
3. 在 Web UI 中实现文件浏览、设置管理和流式聊天功能

## 技术架构

### 组件结构

```
┌─────────────────────────────────────────────────────────────┐
│                    run.js (入口点)                           │
│              解析命令行参数，启动相应服务                      │
└─────────────────────────────────────────────────────────────┘
                           │
              ┌────────────┴────────────┐
              │                         │
              ▼                         ▼
┌─────────────────────────┐   ┌─────────────────────────────┐
│  正常对话模式            │   │  Web UI 模式                  │
│  (run.ts)               │   │  (config_server_final.cjs)   │
│                         │   │                              │
│  - 标准REPL交互          │   │  - Bun HTTP 服务器            │
│  - TTY交互              │   │  - API 端点                   │
│                         │   │  - 静态文件服务               │
└─────────────────────────┘   └─────────────────────────────┘
                                  │
                                  ▼
                    ┌─────────────────────────────┐
                    │   Claude Code 核心模块        │
                    │   (queryModelWithStreaming)  │
                    │                              │
                    │   - init() 初始化            │
                    │   - 配置系统                 │
                    │   - DeepSeek Provider        │
                    └─────────────────────────────┘
```

### 目录结构

```
claude-code-lingxi/
├── external_tools/
│   ├── ui/
│   │   ├── templates/
│   │   │   └── index.html      # Web UI 模板
│   │   ├── static/              # 静态资源
│   │   └── app_v3.py            # 原 Flask 后端（参考）
│   ├── config_server_final.cjs  # 集成后的 Bun 服务器
│   └── executor.cjs             # 外部工具执行器
├── src/
│   ├── entrypoints/
│   │   └── init.ts              # Claude Code 初始化
│   ├── services/api/
│   │   ├── claude.ts            # API 核心函数
│   │   ├── provider.ts          # Provider 选择逻辑
│   │   └── client.ts            # API 客户端
│   ├── utils/
│   │   ├── config.ts            # 配置系统
│   │   ├── messages.js          # 消息处理
│   │   └── systemPromptType.js  # 系统提示类型
│   └── Tool.js                  # 工具权限上下文
├── run.js                       # 主入口脚本
└── docs/
    └── README.md                # 本文档
```

## 核心实现

### 1. 入口脚本 (run.js)

`run.js` 是整个系统的入口点，负责解析命令行参数并启动相应的服务模式。

```javascript
// run.js 关键代码
const args = process.argv.slice(2)

if (args.includes('--config') || args.includes('-c')) {
  // 启动 Web UI 模式
  const configServer = join(__dirname, 'external_tools', 'config_server_final.cjs')
  const child = spawn(bunPath, [configServer], { stdio: 'inherit' })
  child.on('close', (code) => process.exit(code))
} else {
  // 正常对话模式
  // 调用 run.ts
}
```

### 2. 集成 Web 服务器 (config_server_final.cjs)

使用 Bun 运行时创建一个完整的 HTTP 服务器，提供以下功能：

#### 2.1 服务器配置

```javascript
const server = Bun.serve({
  port: 3459,
  hostname: '0.0.0.0',
  async fetch(req) { /* 处理请求 */ },
  error(error) { /* 错误处理 */ }
})
```

#### 2.2 MACRO 全局变量

Claude Code 的构建系统会在构建时注入 `MACRO.VERSION` 等变量。为了在 Bun 服务器中正常运行，需要定义全局变量：

```javascript
if (typeof globalThis.MACRO === 'undefined') {
  globalThis.MACRO = {
    VERSION: '2.1.87',
    BUILD_TIME: new Date().toISOString(),
    PACKAGE_URL: '@anthropic-ai/claude-code',
    NATIVE_PACKAGE_URL: undefined,
    FEEDBACK_CHANNEL: '#claude-code-research',
    ISSUES_EXPLAINER: 'https://github.com/beita6969/claude-code/issues',
    VERSION_CHANGELOG: ''
  }
}
```

#### 2.3 Claude Code API 集成

```javascript
class ClaudeCodeAPIIntegration {
  async initialize() {
    // 设置环境变量
    process.env.DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY || 'sk-xxx'
    process.env.CLAUDE_CODE_GIT_BASH_PATH = 'D:\\software\\Git\\bin\\bash.exe'
    
    // 动态导入并初始化
    const { init } = await import('../src/entrypoints/init.js')
    await init()
  }
  
  async chatStream(message) {
    // 调用 Claude Code 流式 API
    const { queryModelWithStreaming } = await import('../src/services/api/claude.js')
    const { createUserMessage, normalizeMessagesForAPI } = await import('../src/utils/messages.js')
    const { asSystemPrompt } = await import('../src/utils/systemPromptType.js')
    const { getEmptyToolPermissionContext } = await import('../src/Tool.js')
    
    // 构建消息和选项
    const userMessage = createUserMessage(message)
    const messages = normalizeMessagesForAPI([userMessage], tools)
    const systemPrompt = asSystemPrompt('You are Claude Code...')
    
    const options = {
      async getToolPermissionContext() {
        return getEmptyToolPermissionContext()
      },
      model: 'deepseek-chat',
      isNonInteractiveSession: true,
      // ... 其他选项
    }
    
    // 流式迭代
    for await (const event of queryModelWithStreaming({ messages, systemPrompt, ... })) {
      if (event.type === 'assistant_message') {
        // 处理响应
      }
    }
  }
}
```

### 3. API 端点

服务器提供以下 REST API 端点：

| 端点 | 方法 | 功能 |
|------|------|------|
| `/api/chat-stream` | POST | 流式聊天（使用 ReadableStream） |
| `/api/settings` | GET/POST | 读取/保存设置 |
| `/api/mcp` | GET/POST | MCP 服务器配置 |
| `/api/claudemd` | GET/POST | CLAUDE.md 文件管理 |
| `/api/files` | GET | 列出 workspace 目录文件 |

### 4. 文件浏览功能

```javascript
// 列出 workspace 目录
const workspaceDir = join(process.cwd(), 'workspace')
const files = await readdir(workspaceDir)

// 文件预览路由
if (url.pathname.startsWith('/file/')) {
  const filePath = join(workspaceDir, decodeURIComponent(filename))
  if (existsSync(filePath)) {
    const stats = await stat(filePath)
    if (stats.isDirectory()) {
      // 列出目录内容
    } else {
      // 读取文件内容
    }
  }
}
```

### 5. 模板处理

原始 UI 使用 Jinja2 模板引擎（B Flask 应用），集成服务器需要手动处理模板变量：

```javascript
// 处理模板
let html = await readFile(templatePath, 'utf-8')

// 1. 移除模板变量定义
html = html.replace(/{% set FILE_ICONS = \{[\s\S]*?\} %}/g, '')

// 2. 生成文件列表 HTML
let filesHTML = ''
for (const file of files) {
  filesHTML += `<li><a href="/file/${encodeURIComponent(file)}">${icon} ${file}</a></li>`
}

// 3. 替换模板循环
html = html.replace(/{% for file in files %}[\s\S]*?{% endfor %}/g, filesHTML)

// 4. 移除其他模板语法
html = html.replace(/\{\{.*?\}\}/g, '')
html = html.replace(/\{%[\s\S]*?%\}/g, '')
```

## 配置系统

### 用户设置存储

用户设置存储在 `~/.claude/settings.json`：

```json
{
  "user": {
    "env": {
      "DEEPSEEK_API_KEY": "sk-xxx",
      "ANTHROPIC_API_KEY": ""
    }
  }
}
```

### 环境变量

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `DEEPSEEK_API_KEY` | DeepSeek API 密钥 | 无 |
| `CLAUDE_CODE_GIT_BASH_PATH` | Git Bash 路径 | `D:\software\Git\bin\bash.exe` |
| `CLAUDE_CODE_USER_PROMPT` | 用户提示（子进程模式） | 无 |

## 运行模式

### 1. 正常对话模式

```bash
cc "你的问题"
```

启动标准 REPL 交互界面。

### 2. Web UI 模式

```bash
cc --config
# 或
cc -c
```

启动 Web 服务器，访问 `http://localhost:3459` 打开配置界面。

## 技术挑战与解决方案

### 1. Config 访问错误

**问题**: "Config accessed before allowed"

**原因**: 配置系统（`src/utils/config.ts`）要求在使用配置前调用 `enableConfigs()`（通过 `init()`）。

**解决**: 在 API 调用前确保 `init()` 被调用：

```javascript
await api.initialize() // 调用 init()
```

### 2. MACRO 未定义

**问题**: "MACRO is not defined"

**原因**: Claude Code 构建时会注入 `MACRO.VERSION`，但独立服务器中没有定义。

**解决**: 在服务器启动前定义全局变量：

```javascript
globalThis.MACRO = { VERSION: '2.1.87', ... }
```

### 3. 控制器状态错误

**问题**: "Invalid state: Controller is already closed"

**原因**: 在流式响应中，控制器可能在数据发送前就关闭了。

**解决**: 添加安全包装器：

```javascript
let isClosed = false

const safeEnqueue = (text) => {
  if (!isClosed) {
    try {
      controller.enqueue(text)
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
```

### 4. 迭代器错误

**问题**: "Spread syntax requires ...iterable[Symbol.iterator] to be a function"

**原因**: `queryModelWithStreaming` 返回的生成器可能未正确迭代。

**解决**: 显式创建生成器并添加详细日志：

```javascript
const generator = queryModelWithStreaming({ /* options */ })
for await (const event of generator) {
  // 处理事件
}
```

### 5. 回退机制

当直接 API 调用失败时，系统会自动回退到子进程方式：

```javascript
try {
  // 直接 API 调用
  for await (const event of queryModelWithStreaming({ ... })) { }
} catch (error) {
  // 回退到子进程
  await this.fallbackToChildProcess(message, safeEnqueue, safeClose)
}
```

子进程方式使用 `spawn` 启动新的 Bun 进程来运行 `run.js --print`。

## 依赖项

### 运行时

- **Bun**: 主要运行时环境
- **Node.js**: 仅用于子进程回退

### 关键模块

- `@anthropic-ai/sdk`: Anthropic API SDK
- `bun:bundle`: Bun 特性检测
- `fs/promises`: 文件系统操作
- `path`: 路径处理

## 文件图标映射

系统维护了丰富的文件图标映射：

```javascript
const FILE_ICONS = {
  'directory': '📁',
  '.py': '🐍',
  '.js': '🚀',
  '.ts': '🟦',
  '.html': '🌐',
  '.md': '📝',
  '.json': '📦',
  // ... 更多
}
```

## 注意事项

1. **API 密钥安全**: 不要将 API 密钥提交到版本控制系统
2. **端口冲突**: 默认使用 3459 端口，确保该端口未被占用
3. **工作目录**: 服务器会在当前工作目录查找 `workspace` 目录
4. **超时处理**: 聊天请求默认 30 秒超时

## 未来改进

1. **直接 API 优化**: 修复直接 API 调用的问题，移除回退机制
2. **错误处理**: 添加更详细的错误日志和用户友好的错误提示
3. **WebSocket 支持**: 使用 WebSocket 实现更高效的实时通信
4. **用户认证**: 添加用户认证功能，保护配置界面
5. **MCP 集成**: 完善 MCP 服务器配置和工具加载
