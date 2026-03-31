# Claude Code 源码 - 可构建的研究分支（感兴趣的可以二次开发）

> 一个**可构建、可修改、可运行**的 Claude Code 源码版本。

基于 2026-03-31 通过 npm 源码映射泄露公开暴露的 Claude Code 源码快照。原始快照只包含原始 TypeScript 源码，没有构建配置——无法编译或运行。本分支重构了完整的构建系统并修复了所有缺失的组件以使其可用。

---

## 相比原始快照的变化

原始快照**没有 `package.json`、`tsconfig.json`、锁文件和构建脚本**。源码映射中还缺失了超过 100 个内部/功能门控模块。

### 构建系统（已重构）

| 文件 | 用途 |
|------|---------|
| `package.json` | 从约 1,900 个源文件中逆向工程的 60+ 个 npm 依赖 |
| `tsconfig.json` | TypeScript 配置（ESNext + JSX + Bun 打包器解析）|
| `bunfig.toml` | Bun 运行时配置 |
| `.gitignore` | 排除 `node_modules/`、`dist/`、锁文件 |

### 存根模块（已创建）

原始源码导入了许多 Anthropic 内部包和功能门控模块，这些包未包含在泄露中。创建了最小化存根以完成构建：

| 类别 | 数量 | 示例 |
|----------|-------|---------|
| Anthropic 内部包（`@ant/*`）| 4 | computer-use-mcp, computer-use-swift, claude-for-chrome-mcp |
| Native 插件 | 3 | color-diff-napi, audio-capture-napi, modifiers-napi |
| 云服务提供商 SDK | 6 | Bedrock/Foundry/Vertex SDK, AWS STS, Azure Identity |
| OpenTelemetry 导出器 | 10 | OTLP gRPC/HTTP/Proto 导出器 |
| 其他可选包 | 2 | sharp, turndown |
| 功能门控源模块 | ~90 | 工具、命令、服务、组件（从源码映射中排除）|

### 源码修复

| 文件 | 变更 |
|------|--------|
| `src/main.tsx` | 运行时 `MACRO` 常量注入（生产环境为编译时定义）|
| `src/main.tsx` | 修复 Commander.js `-d2e` 短标志不兼容问题 |
| `src/bootstrap/state.ts` | 添加缺失的 `isReplBridgeActive()` 导出 |
| `src/types/connectorText.ts` | 添加 `isConnectorTextBlock` 函数存根 |
| `src/tools/WorkflowTool/constants.ts` | 添加 `WORKFLOW_TOOL_NAME` 导出 |
| `node_modules/bundle/` | `bun:bundle` 功能标志系统的运行时 polyfill |
| `src/services/api/client.ts` | 添加 DeepSeek 适配器，支持 Anthropic/DeepSeek 切换 |
| `src/services/api/provider.ts` | 新增 provider 选择逻辑 |
| `src/services/api/deepseek.ts` | DeepSeek 客户端封装 |
| `src/services/api/claude.ts` | 适配 DeepSeek 的 token 限制（最大 8192）|
| `run.js` | CLI 包装脚本，解决 Windows 参数传递问题 |
| `cc.cmd` | Windows CMD 批处理入口 |

---

## 快速开始

### 前置条件

在开始之前，你需要安装以下软件：

| 软件 | 说明 | 安装方式 |
|------|------|----------|
| **Git** | 版本控制工具 | [官网下载](https://git-scm.com) |
| **Node.js** | JavaScript 运行时（推荐 18+）| [官网下载](https://nodejs.org) |
| **npm** | Node.js 包管理器（随 Node.js 安装）| 随 Node.js 一起安装 |
| **Bun** | 项目运行时（>= 1.3.x）| 见下方安装方法 |

#### 安装 Bun

**方法一：使用 npm 全局安装（推荐）**

如果你的电脑上已经安装了 Node.js 和 npm，可以使用此方法：

```bash
npm install -g bun
```

安装完成后，使用以下命令验证：

```bash
bun --version
```

**方法二：使用官方安装脚本（Linux/macOS/WSL）**

```bash
curl -fsSL https://bun.sh/install | bash
```

**方法三：Windows 直接下载**

从 [Bun 官网](https://bun.sh) 下载 Windows 版本，或使用 Winget：

```powershell
winget install oven-bun.Bun
```

---

- 有效的认证（Anthropic API Key 或 DeepSeek API Key）

### 支持的模型

本项目支持两种模型提供商：

#### Anthropic（默认）

```bash
# 设置 API Key
export ANTHROPIC_API_KEY=your-anthropic-key

# 运行
bun run.js --print "你的提示"
```

#### DeepSeek

```bash
# 设置 API Key（设置后自动切换到 DeepSeek）
export DEEPSEEK_API_KEY=your-deepseek-key

# 可选配置
export DEEPSEEK_BASE_URL=https://api.deepseek.com  # 默认值
export DEEPSEEK_MODEL=deepseek-chat  # 默认值

# 运行
bun run.js --print "你的提示"

# 或使用 stdin
echo "你的提示" | bun run.js --print
```

### 安装和构建

```bash
git clone https://github.com/Shybert-AI/claude-code-deepseek.git
cd claude-code-deepseek

# 安装依赖
bun install

# 构建（生成 dist/main.js，约 20MB）
bun build src/main.tsx --outdir=dist --target=bun
```

### 运行

本项目支持两种运行模式：**非交互模式（CLI）**和**交互模式（REPL）**。

#### 非交互模式（CLI）

适合脚本、管道、一次性查询。使用 `--print` 参数：

![CLI 模式](assert/CLI.png)

```cmd
REM Windows CMD
set DEEPSEEK_API_KEY=your-deepseek-key
set CLAUDE_CODE_GIT_BASH_PATH=D:\software\Git\bin\bash.exe

# 使用 cc 命令
cc --print "你好"
cc --print --system-prompt "你是一个有帮助的助手" "你好"
```

```bash
# MINGW64 / Git Bash
export DEEPSEEK_API_KEY=your-deepseek-key
export CLAUDE_CODE_GIT_BASH_PATH="D:\software\Git\bin\bash.exe"

# 使用 run.js
echo "你好" | bun run.js --print
bun run.js --print "你好"
```

#### 交互模式（REPL）

启动交互式对话界面，可以连续对话：

![交互模式](assert/jiaohushi.png)

```cmd
REM Windows CMD（推荐）
set DEEPSEEK_API_KEY=your-deepseek-key
set CLAUDE_CODE_GIT_BASH_PATH=D:\software\Git\bin\bash.exe

REM 直接运行 cc 进入交互模式
cc
```

在交互模式中：
- 直接输入问题并回车发送
- 使用 `exit` 或 `Ctrl+C` 退出
- 支持命令历史（上下箭头）

#### 其他参数

```bash
# JSON 输出
bun run.js --print "你的提示" --output-format json

# 带系统提示
bun run.js --print --system-prompt "你是一个资深市场分析师" "写一份市场报告"

# 交互式 REPL 模式（需要 TTY）
bun run.js
```

> **注意**：
> - 如果同时设置了 `ANTHROPIC_API_KEY` 和 `DEEPSEEK_API_KEY`，优先使用 DeepSeek
> - Windows 用户需要设置 `CLAUDE_CODE_GIT_BASH_PATH` 指向 Git Bash 的 bash.exe
> - MINGW64 环境可以直接设置环境变量后使用 `bun run.js`

---

## 使用示例

### 简单对话

```cmd
D:\mywork\pythonProject\claude-code-lingxi>cc --print "你好，你是谁"
你好！我是Claude，由Anthropic开发的AI助手。我可以帮助你完成各种任务，包括：

- 回答问题
- 文本处理（写作、编辑、翻译、总结）
- 编程帮助
- 学习辅导
- 创意工作
- 分析思考

有什么具体需要帮助的吗？
```

### 生活问题

```cmd
D:\mywork\pythonProject\claude-code-lingxi>cc --print "我想去洗车，洗车店距离我家 50 米，你说我应该开车过去还是走过去？"
从距离来看，强烈建议你走路过去。

理由如下：
1. 距离极短：50 米步行只需 1 分钟左右
2. 开车不划算：短距离行驶对发动机不好
3. 停车可能麻烦
4. 环保与健康

除非你洗完车要立刻去别的地方，否则步行是最合理的选择。
```

### 带系统提示

```cmd
D:\mywork\pythonProject\claude-code-lingxi>cc --print --system-prompt "你是一个资深市场分析师，有10年互联网行业研究经验" "请为iPhone产品写一份2026年Q1市场分析报告"
我将为您撰写一份详细的iPhone产品2026年第一季度市场分析报告...
```

---

## DeepSeek 限制说明

**重要提示**：DeepSeek API 与 Anthropic API 存在重要差异：

| 功能 | Anthropic | DeepSeek |
|------|-----------|----------|
| 工具调用 | ✅ 支持 | ❌ 不支持 |
| 文件操作 | ✅ 支持 | ❌ 不支持 |
| WebSearch | ✅ 支持 | ❌ 不支持 |
| 纯文本对话 | ✅ 支持 | ✅ 支持 |

使用 DeepSeek 时，模型无法执行任何工具（如文件读取、编辑、搜索等），只能进行纯文本对话。这是由 DeepSeek API 的设计限制导致的，不是适配问题。

如果需要完整工具功能，请使用 Anthropic API：

```cmd
set ANTHROPIC_API_KEY=your-key
cc --print "列出当前目录的文件"
```

---

## 代码修改说明

本项目在原版 Claude Code 源码基础上进行了以下修改，以支持 DeepSeek API：

### 核心修改

| 文件 | 修改内容 |
|------|----------|
| `src/services/api/client.ts` | 添加 DeepSeek 适配器，使用 OpenAI SDK 调用 DeepSeek API |
| `src/services/api/provider.ts` | 添加 provider 选择逻辑，根据环境变量判断使用哪个 API |
| `src/services/api/deepseek.ts` | 新增 DeepSeek 客户端封装模块 |
| `src/services/api/claude.ts` | 适配 DeepSeek 的 token 限制（最大 8192）|
| `src/services/api/errors.ts` | 添加 DeepSeek 401 错误处理 |

### 兼容性修复

| 文件 | 修改内容                                    |
|------|-----------------------------------------|
| `src/utils/messages.ts` | 修复空消息检查，防止 undefined 错误                 |
| `src/utils/queryHelpers.ts` | 修复 `isResultSuccessful` 函数，正确处理空内容消息    |
| `src/QueryEngine.ts` | 修复空 assistant 消息导致 "Execution error" 的问题 |
| `src/hooks/useApiKeyVerification.ts` | 跳过 DeepSeek 的 Anthropic API Key 验证      |
| `src/utils/auth.ts` | 交互模式下跳过 OAuth 认证                        |
| `src/utils/preflightChecks.tsx` | 交互模式下跳过预检查                        |
| `src/entrypoints/init.ts` | 交互模式下跳过 OAuth 初始化                 |
| `src/main.tsx` | 修复 Windows MINGW64 环境下的 TTY 检测问题        |
| `src/utils/renderOptions.ts` | 添加 Windows CONIN$ 作为交互模式输入源             |

### 运行脚本

| 文件 | 说明 |
|------|------|
| `run.js` | CLI 包装脚本，设置 Git Bash 路径 |
| `run-deepseek.js` | DeepSeek 专用运行脚本 |
| `cc.cmd` | Windows CMD 入口命令 |

---

## 未来改进方向

### 外部知识注入方案

由于 DeepSeek API 不支持工具调用，无法直接执行文件操作或 WebSearch。但可以通过以下方式实现类似功能：

#### 1. 文件知识注入
- 在发送请求前，自动读取项目中的关键文件（如 README、代码结构）
- 将文件内容注入到 system prompt 中，让模型了解项目上下文
- 实现方式：在 `src/services/api/claude.ts` 中添加文件扫描逻辑

#### 2. Web 搜索结果注入
- 调用第三方 Web Search API（如 Tavily、DuckDuckGo）
- 将搜索结果格式化为文本，注入到用户问题中
- 实现方式：添加简单的搜索工具，在请求前执行并注入结果

#### 3. 代码执行结果注入
- 对于代码相关问题，可以在本地执行代码并返回结果
- 将执行输出作为上下文注入

这些方案的核心思想是：**在请求前准备知识，在回答时使用**，而不是依赖模型主动调用工具。

---

## 架构概览

```
src/
├── main.tsx              # CLI 入口点（Commander.js + React/Ink）
├── QueryEngine.ts        # 核心 LLM API 引擎
├── query.ts              # 代理循环（async generator）
├── Tool.ts               # 工具类型定义
├── tools.ts              # 工具注册表
├── commands.ts           # 命令注册表
├── context.ts            # 系统提示上下文
│
├── tools/                # 40+ 工具实现
│   ├── AgentTool/        # 子代理生成与协调
│   ├── BashTool/         # Shell 命令执行
│   ├── FileReadTool/     # 文件读取
│   ├── FileEditTool/     # 文件编辑
│   ├── GrepTool/         # ripgrep 搜索
│   ├── MCPTool/          # MCP 服务器工具调用
│   ├── SkillTool/        # 技能执行
│   └── ...
│
├── services/             # 外部集成
│   ├── api/              # Anthropic API 客户端 + DeepSeek 适配器
│   ├── mcp/              # MCP 服务器管理
│   └── ...
│
├── memdir/               # 持久化内存系统
├── skills/               # 技能系统（内置 + 用户）
├── components/           # React/Ink 终端 UI
├── hooks/                # React hooks
├── coordinator/          # 多代理编排
└── stubs/                # 缺失内部模块的存根包
```

### 关键系统

| 系统 | 文件 | 描述 |
|--------|-------|-------------|
| **代理循环** | `query.ts`, `QueryEngine.ts` | `while(true)` async generator：查询 -> 工具调用 -> 结果 -> 循环 |
| **内存** | `memdir/` | 4 种类型的基于文件的内存（用户/反馈/项目/引用），带 MEMORY.md 索引 |
| **MCP** | `services/mcp/` | Model Context Protocol 服务器管理（stdio/http/sse/ws）|
| **技能** | `skills/`, `tools/SkillTool/` | 可重用的工作流模板（SKILL.md 格式）|
| **代理** | `tools/AgentTool/` | 通过 `.claude/agents/*.md` 自定义代理类型 |
| **系统提示** | `constants/prompts.ts` | 分层提示：静态 -> 动态 -> 内存 -> 代理 |

### 扩展点（无需修改源码）

| 机制 | 位置 | 格式 |
|-----------|----------|--------|
| 自定义技能 | `.claude/skills/name/SKILL.md` | YAML frontmatter + Markdown |
| 自定义代理 | `.claude/agents/name.md` | YAML frontmatter + Markdown |
| MCP 服务器 | `.mcp.json` | JSON 配置 |
| Hooks | `~/.claude/settings.json` | JSON 事件-动作映射 |

---

## 功能标志

`bun:bundle` 的 `feature()` 函数控制功能门控。在此构建中，所有功能默认**禁用**。要启用功能，请编辑 `node_modules/bundle/index.js`：

```javascript
const ENABLED_FEATURES = new Set([
  // 取消注释以启用：
  // 'KAIROS',              // 助手模式
  // 'PROACTIVE',           // 主动模式
  // 'BRIDGE_MODE',         // IDE 桥接
  // 'VOICE_MODE',          // 语音输入
  // 'COORDINATOR_MODE',    // 多代理协调器
  // 'EXTRACT_MEMORIES',    // 后台内存提取
  // 'TEAMMEM',             // 团队内存
])
```

---

## 技术栈

| 层级 | 技术 |
|-------|-----------|
| 运行时 | Bun |
| 语言 | TypeScript（严格模式）|
| 终端 UI | React + Ink |
| CLI | Commander.js |
| 验证 | Zod v4 |
| 搜索 | ripgrep |
| 协议 | MCP SDK, LSP |
| API | Anthropic SDK, OpenAI SDK (DeepSeek) |
| 遥测 | OpenTelemetry |

---

## 规模

- **约 1,900 个源文件**
- **512,000+ 行 TypeScript**
- **40+ 工具**、**100+ 命令**、**140+ UI 组件**
- **20MB** 编译后的包

---

## 免责声明

- 本仓库仅用于**教育和研究目的**。
- 原始 Claude Code 源码是 **Anthropic** 的财产。
- 本仓库**与 Anthropic 没有关联、不被 Anthropic 认可或由 Anthropic 维护**。
- DeepSeek 支持为**第三方修改**，使用 DeepSeek API 需要遵守 [DeepSeek 使用条款](https://cdn.deepseek.com/policies/zh-CN/deepseek-privacy-policy.html)。
- 原始源码暴露时间：2026-03-31 通过 npm 源码映射泄露。
- 初始分支采用： https://github.com/beita6969/claude-code
