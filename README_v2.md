# Claude Code 源码 - 可构建的研究分支（DeepSeek 支持版）

> 一个**可构建、可修改、可运行**的 Claude Code 源码版本，支持 DeepSeek API + Python 自动化。

基于 2026-03-31 通过 npm 源码映射泄露公开暴露的 Claude Code 源码快照。原始快照只包含原始 TypeScript 源码，没有构建配置——无法编译或运行。本分支重构了完整的构建系统并修复了所有缺失的组件以使其可用，同时添加了 DeepSeek API 支持和 Python 集成。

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

---

## 快速开始

### 前置条件

| 软件 | 说明 | 安装方式 |
|------|------|----------|
| **Git** | 版本控制工具 | [官网下载](https://git-scm.com) |
| **Bun** | 项目运行时（>= 1.3.x）| 见下方安装方法 |
| **Python (推荐 Anaconda)** | 外部 Python 工具（可选）| 见下方安装方法 |

#### 安装 Bun

```bash
# Windows (管理员权限)
powershell -ExecutionPolicy Bypass -c "irm bun.sh/install.ps1 | iex"

# 或使用 Winget
winget install oven-bun.Bun
```

#### 安装 Python（推荐 Anaconda）

强烈建议安装 Anaconda 以获得完整的数据科学工具链：

```bash
# 方式1：安装 Anaconda（推荐）
# 下载地址：https://www.anaconda.com/download/success
# 安装时勾选"添加到 PATH"或手动配置环境变量

# 方式2：Miniconda（最小安装）
# 下载地址：https://docs.conda.io/en/latest/miniconda.html

# 方式3：直接安装 Python
# 下载地址：https://www.python.org/downloads/
```

**配置 Python 路径：**

编辑 `run.js` 中的 Python 路径配置：

```javascript
// run.js 中的 Python 配置（约第924行）
const pythonExe = 'D:\\path\\to\\python.exe'
// 例如：'D:\\mywork\\pythonProject\\claude-code-lingxi\\external_tools\\anaconda\\python.exe'
```

#### 环境配置

```bash
# 复制 Git Bash 到 external_tools（如果不存在）
cp /d/software/Git/bin/bash.exe external_tools/bash.exe
```

---

## Python 集成能力

你已有的工具链 + Python 后，能做什么？

| 能力 | 当前状态 | 集成 Python 后 |
|------|----------|----------------|
| 文件读写 | ✅ bash + 文件工具 | 不变，但 Python 可以处理更复杂的格式（Excel、PDF、图像） |
| 运行 Node 代码 | ✅ node.exe | 不变 |
| 运行 Python 脚本 | ❌ | ✅ 数据分析、爬虫、自动化脚本、AI 模型推理 |
| 自动安装依赖 | ❌ | ✅ pip 自动补全缺失包 |
| 生成完整项目 | 前端项目（HTML/JS） | 全栈项目（Flask/Django 后端 + 前端） |
| 数据处理 | 无 | pandas + matplotlib 生成图表 |
| 系统自动化 | bash 脚本 | Python 可以跨平台（Windows/Linux/Mac） |

### 使用示例

```bash
# 数据分析 - 读取 Excel 并生成图表
cc --print "写一个Python脚本，读取workspace/sales_data.xlsx并画出销售额趋势图"

# 自动化 - 批量处理文件
cc --print "写一个Python脚本，批量压缩workspace目录下的图片"

# Web 爬虫
cc --print "写一个Python爬虫，抓取某网站的文章标题"

# 机器学习
cc --print "用Python写一个简单的线性回归预测模型"

# 自动化测试
cc --print "写一个Python脚本来测试我的API接口"
```

### 自动依赖安装

当运行的 Python 脚本缺少依赖时，系统会自动检测并安装：

```
📦 检查依赖...
📥 正在安装/修复依赖...
Successfully installed numpy-1.21.6
✅ 依赖安装完成

🚀 执行脚本: sales_trend_plot.py
```

---

### 支持的模型

本项目支持两种模型提供商：**DeepSeek（默认）** 或 **Anthropic**。

#### DeepSeek（默认）

```bash
# 使用 cc 命令（推荐）
cc --print "你好"
cc --print "列出当前目录"
cc --print "查看 package.json"

# 或使用 run.js
bun run.js --print "你好"
```

#### Anthropic

```bash
export ANTHROPIC_API_KEY=your-anthropic-key
unset DEEPSEEK_API_KEY
cc --print "你好"
```

---

## 使用方法

### 命令行模式（--print）

适合脚本、管道、一次性查询：

```bash
# 基本用法
cc --print "你好"
cc -p "你好"

# 带系统提示
cc --print --system-prompt "你是一个资深市场分析师" "写一份市场报告"

# 列出目录文件
cc --print "列出当前目录的文件"

cc --print "帮我在workspace目录下新建文件加，myshy"
cc --print "帮我在workspace目录下新建文件夹，myshy,给文件夹里写一个文件，内容是今天天气怎么样"

# Python 数据分析
cc --print "写一个Python脚本，读取workspace/sales_data.xlsx并画出销售额趋势图"

# 查看文件内容
cc --print "查看 package.json"
```

### 交互模式

```bash
# 直接运行 cc 进入交互模式
cc

# 或带问题
cc "你好"
```

---

## 自动生成项目代码

使用 `--print` 模式时，系统会自动调用 DeepSeek API 生成完整的项目代码，并保存到 `workspace` 目录下的新项目目录中。

### 工作流程

1. **获取文件清单** - 先调用 DeepSeek API 获取需要创建的所有文件路径
2. **创建项目目录** - 根据技术栈关键词自动生成项目目录名（如 `flask_时间戳`）
3. **生成任务计划** - 自动创建 `todo.md` 文件，包含完整的任务列表
4. **依次生成文件** - 对每个文件单独调用 API 获取代码内容并保存
5. **自动执行脚本** - 如果生成了 Python 脚本，会自动执行并生成输出文件

### 使用示例

```bash
# 生成 Python 数据分析项目
cc --print "写一个Python脚本，读取workspace/sales_data.xlsx并画出销售额趋势图"

# 生成 Flask 项目
cc --print "帮我写一个flask项目，需要index.html"

# 生成 Node.js 项目
cc --print "写一个node.js的web项目"

# 生成带模板的 Flask 项目
cc --print "帮我写一个采用flask框架部署的python工程,需要有index.html"
```

### 生成结果

```
workspace/
└── project_1775222253089/           # 项目目录（自动命名）
    ├── todo.md                     # 任务计划清单（包含输出文件）
    ├── sales_trend_plot.py         # Python 脚本
    └── output.png                  # 生成的图表
```

### todo.md 文件格式

自动生成的 `todo.md` 包含完整的任务计划和输出文件：

```markdown
# 项目任务清单

## 项目信息
- **项目名称**: project_1775222253089
- **用户需求**: 写一个Python脚本，读取workspace/sales_data.xlsx并画出销售额趋势图
- **生成时间**: 2026/4/3 21:17:33

## 文件清单
- sales_trend_plot.py

## 输出文件
- output.png

> ✅ 脚本已自动执行并生成以上输出文件

## 任务列表（TODO）
...
```

---

## 功能支持

| 功能 | DeepSeek | Anthropic |
|------|----------|-----------|
| 纯文本对话 | ✅ | ✅ |
| 文件操作 | ✅ (外部工具注入) | ✅ |
| 目录列表 | ✅ (外部工具注入) | ✅ |
| Git 状态 | ✅ (外部工具注入) | ✅ |
| Python 脚本执行 | ✅ | ❌ |
| 自动依赖安装 | ✅ | ❌ |
| 工具调用 | ❌ | ✅ |

### 外部工具注入

DeepSeek 不支持工具调用，但通过**请求前注入**模式实现了文件操作功能：

1. 解析用户输入，检测需要哪些文件操作
2. 自动执行相关命令（`ls`、`cat`、`git status` 等）
3. 将结果注入到 prompt 中，让模型"看到"文件内容

**支持的命令：**
- 列出目录：`列出当前目录`、`ls`、`list files`
- 读取文件：`查看 package.json`、`cat file`、`read file`
- Git 状态：`git status`

---

## 代码修改说明

本项目在原版 Claude Code 源码基础上进行了以下修改：

### DeepSeek 支持

| 文件 | 修改内容 |
|------|----------|
| `src/services/api/client.ts` | 添加 DeepSeek 适配器，使用 OpenAI SDK |
| `src/services/api/provider.ts` | 添加 provider 选择逻辑 |
| `src/services/api/claude.ts` | 适配 DeepSeek token 限制（最大 8192），添加外部工具注入 |
| `src/services/api/errors.ts` | 添加 DeepSeek 错误处理 |

### Python 集成

| 文件 | 修改内容 |
|------|----------|
| `run.js` | 添加 Python 脚本执行能力，自动依赖安装，matplotlib 中文支持 |

### Windows 兼容性

| 文件 | 修改内容 |
|------|----------|
| `src/main.tsx` | 修复 MINGW64 环境下的 TTY 检测 |
| `src/utils/renderOptions.ts` | 添加 Windows CONIN$ 作为交互模式输入源 |
| `src/utils/windowsPaths.ts` | 修复 Windows 路径检查 |

### 启动脚本

| 文件 | 说明 |
|------|------|
| `run.js` | 主程序（设置环境变量 + Python 执行）|
| `cc.bat` | Windows CMD 入口 |
| `cc.sh` | Git Bash 入口 |

---

## 配置说明

### 工作目录配置

项目使用 `workspace` 目录作为默认工作目录，用于文件操作和存储。

**目录结构：**
```
project/
├── workspace/          # 工作目录（默认）
│   ├── myshy/         # 用户创建的文件夹
│   └── note.txt       # 用户创建的文件
│   └── ...
```

**配置位置：** 在 `run.js` 中配置

```javascript
// run.js 中的配置
const WORKSPACE_DIR = 'workspace'  // 工作目录名称
const EXTERNAL_BASH = process.env.CLAUDE_CODE_GIT_BASH_PATH || 'D:\\software\\Git\\bin\\bash.exe'

// Python 配置
const pythonExe = 'D:\\your\\path\\to\\python.exe'
```

### 环境变量

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `DEEPSEEK_API_KEY` | DeepSeek API 密钥 | - |
| `CLAUDE_CODE_GIT_BASH_PATH` | Git Bash 路径 | `D:\software\Git\bin\bash.exe` |

### 修改工作目录

如需修改默认工作目录，编辑 `run.js`：

```javascript
// 修改此行即可更改工作目录
const WORKSPACE_DIR = 'your_directory'
```

---

## 使用示例

### 创建文件夹并写入文件

```bash
cc --print "帮我在workspace目录下新建文件夹，myshy,给文件夹里写一个文件，内容是今天天气怎么样"
```

### Python 数据分析

```bash
cc --print "写一个Python脚本，读取workspace/sales_data.xlsx并画出销售额趋势图"
```

生成的文件：
- `workspace/project_*/sales_trend_plot.py` - Python 脚本
- `workspace/project_*/output.png` - 生成的图表
- `workspace/project_*/todo.md` - 项目清单

### 项目结构

```
claude-code-lingxi/
├── run.js              # 主程序（含 Python 执行）
├── cc.bat              # Windows 入口
├── cc.sh               # Bash 入口
├── external_tools/     # 外部工具
│   ├── bash.exe        # Git Bash
│   ├── executor.cjs    # 智能执行器
│   ├── file_tool.cjs   # 文件工具
│   └── anaconda/       # Python 环境（可选）
├── src/
│   ├── main.tsx        # CLI 入口
│   └── services/api/   # API 客户端
│       ├── client.ts   # DeepSeek + Anthropic 适配器
│       └── provider.ts # Provider 选择
└── package.json
```

## Web UI 说明

启动 Web UI：
```bash
cc --config
# 浏览器访问 http://localhost:3460
```

### 功能对比

| 功能 | CLI (cc --print) | Web UI |
|------|------------------|--------|
| 纯文本对话 | ✅ | ✅ |
| 自动生成代码文件 | ✅ | ❌ |
| Python 脚本执行 | ✅ | ❌ |
| 文件预览 | ❌ | ✅ |

### 当前限制

Web UI 使用 DeepSeek API 进行对话，但**不支持自动生成代码文件**。如需生成代码文件，请使用 CLI 模式：
```bash
cc --print "写一个Python脚本，读取workspace/sales_data.xlsx并画出销售额趋势图"
```

---

## 常见问题

### Q: cc 命令找不到？

Windows 上 cc 可能是 GCC 编译器。改用：
```bash
./cc.sh --print "你好"
# 或
bun run.js --print "你好"
```

### Q: 显示 "null" 无输出？

确保在 Git Bash 环境中运行，或设置环境变量后使用 `bun run.js`。

### Q: 交互模式无法启动？

交互模式需要 TTY 支持。在 Git Bash 中运行：
```bash
./cc.sh
```

### Q: Python 脚本执行失败？

1. 检查 Python 路径是否正确配置
2. 缺少依赖时会自动安装，如仍失败请手动安装：
```bash
pip install pandas matplotlib openpyxl numpy
```

### Q: 图表中文乱码？

代码已内置中文字体检测逻辑：
- 检测系统是否有 SimHei、Microsoft YaHei 等字体
- 如无中文字体，自动切换为英文标签

### Q: 如何使用 MCP 搜索工具？

由于当前网络环境无法访问外网，以下是本地替代方案：

#### 本地代码搜索

```bash
# 搜索代码
cc --print "搜索代码 queryFunction"

# 列出项目文件
cc --print "列出目录"
```

#### 支持的功能

| 功能 | 命令示例 |
|------|----------|
| 列出目录 | `列出当前目录的文件` |
| 读取文件 | `查看 package.json` |
| Git 状态 | `git status` |
| 代码搜索 | `搜索代码 useApiKey` |
| 项目结构 | `查看项目结构` |
