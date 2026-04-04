# Claude Code 源代码文档索引

本文档是 Claude Code CLI 源代码的综合文档索引，帮助开发者理解 51 万行代码的组织结构。

## 目录结构总览

```
src/
├── main.tsx              # 主入口 (805KB, 最大文件)
├── query.ts              # 查询处理逻辑 (68KB)
├── QueryEngine.ts        # 查询引擎 (47KB)
├── Tool.ts               # 工具基类 (29KB)
├── commands.ts           # 命令定义 (25KB)
├── interactiveHelpers.tsx # 交互辅助 (57KB)
├── tools.ts              # 工具工具 (17KB)
├── history.ts            # 历史管理 (14KB)
├── context.ts            # 上下文定义 (6KB)
├── cost-tracker.ts       # 成本追踪 (10KB)
│
├── assistant/            # 会话管理
├── bootstrap/            # 状态引导
├── bridge/               # REPL桥接 (远程会话)
├── buddy/                # AI伙伴
├── cli/                  # CLI实现
├── commands/             # 命令实现 (~100个)
├── components/           # React组件 (~150个)
├── constants/            # 常量定义
├── context/              # React Context
├── coordinator/          # 协调器
├── hooks/                # React Hooks (~80个)
├── ink/                  # 终端UI工具
├── jobs/                 # 后台任务
├── keybindings/          # 键盘绑定
├── memdir/               # 团队记忆
├── migrations/           # 数据迁移
├── moreright/            # 扩展上下文
├── native-ts/            # 原生绑定
├── outputStyles/         # 输出样式
├── plugins/              # 插件系统
├── proactive/            # 主动建议
├── query/                # 查询子模块
├── remote/               # 远程会话
├── schemas/              # Zod验证模式
├── screens/              # 全屏视图
├── sdk/                  # SDK类型
├── server/               # 服务器实现
├── services/             # 服务层 (~30个子目录)
├── skills/               # 技能系统
├── ssh/                  # SSH会话
├── state/                # 应用状态
├── stubs/                # 类型存根
├── tasks/                # 任务实现
├── tools/                # 工具实现 (~60个)
├── types/                # TypeScript类型
├── upstreamproxy/        # 上游代理
├── utils/                # 工具函数 (~150+)
├── vim/                  # Vim模式
├── voice/                # 语音功能
└── yolo-classifier-prompts/ # YOLO分类器
```

## 核心模块文档

### 入口与查询

| 文档 | 说明 |
|------|------|
| [入口与主程序](./entrypoints/README.md) | main.tsx, entry.ts, 启动流程 |
| [查询引擎](./query/README.md) | query.ts, QueryEngine.ts |
| [工具系统](./tools-system/README.md) | Tool.ts, tools.ts |

### 服务层

| 文档 | 说明 |
|------|------|
| [API服务](./services/api/README.md) | Claude API, Provider配置 |
| [MCP服务](./services/mcp/README.md) | MCP服务器集成 |
| [分析服务](./services/analytics/README.md) | 分析与监控 |
| [会话压缩](./services/compact/README.md) | 上下文压缩 |

### 用户界面

| 文档 | 说明 |
|------|------|
| [React组件](./components/README.md) | UI组件系统 |
| [React Hooks](./hooks/README.md) | 状态与交互钩子 |
| [键盘绑定](./keybindings/README.md) | 快捷键系统 |
| [终端渲染](./ink/README.md) | 终端输出处理 |

### 工具与命令

| 文档 | 说明 |
|------|------|
| [工具实现](./tools/README.md) | 文件编辑、Shell、搜索等 |
| [Slash命令](./commands/README.md) | /git, /bash, /webfetch等 |

### 远程与协作

| 文档 | 说明 |
|------|------|
| [桥接系统](./bridge/README.md) | 远程REPL会话 |
| [SSH会话](./ssh/README.md) | SSH远程连接 |
| [团队记忆](./memdir/README.md) | 跨会话记忆 |

### 基础设施

| 文档 | 说明 |
|------|------|
| [状态管理](./state/README.md) | 应用状态 |
| [工具函数](./utils/README.md) | 通用工具 |
| [数据迁移](./migrations/README.md) | 版本迁移 |

## 代码统计

| 类别 | 数量 | 说明 |
|------|------|------|
| Tools | ~60 | Claude工具 (bash, edit, grep, MCP等) |
| Commands | ~100 | Slash命令 |
| Components | ~150 | React UI组件 |
| Hooks | ~80 | React钩子 |
| Utils | ~150+ | 工具函数 |
| Services | ~30 | 后端服务 |

## 关键文件说明

### 最大的文件

1. **main.tsx** (805KB) - React根组件，应用主入口
2. **print.ts** (212KB) - CLI输出打印
3. **REPL.tsx** (895KB) - 主REPL屏幕
4. **useTypeahead.tsx** (212KB) - 自动补全
5. **LogSelector.tsx** (200KB) - 日志选择器

### 核心逻辑文件

- **query.ts** (68KB) - 查询处理核心逻辑
- **QueryEngine.ts** (47KB) - 查询引擎实现
- **Tool.ts** (29KB) - 工具基类定义
- **state.ts** (56KB) - 状态引导

## 依赖关系

```
main.tsx
  ├── screens/REPL.tsx
  │   ├── components/*
  │   ├── hooks/*
  │   └── context/*
  ├── services/api/*
  ├── tools/*
  └── state/*
```

## 相关文档

- [Web UI 集成](./external_tools/README.md)
- [API 集成指南](./external_tools/API-INTEGRATION.md)
- [外部工具执行器](./external_tools/EXTERNAL-TOOLS.md)
