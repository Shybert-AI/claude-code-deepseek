# React 组件系统

## 概述

Claude Code 使用 React 构建终端界面，包含约 150 个组件。本文档介绍核心组件架构。

## 目录结构

```
src/components/
├── Messages.tsx        # 消息显示 (147KB)
├── MessageSelector.tsx # 消息选择 (115KB)
├── MessageRow.tsx      # 单条消息 (48KB)
├── LogSelector.tsx     # 日志选择 (200KB)
├── Feedback.tsx        # 反馈对话框 (87KB)
├── ScrollKeybindingHandler.tsx # 滚动处理 (149KB)
├── VirtualMessageList.tsx # 虚拟消息列表 (148KB)
├── FullscreenLayout.tsx # 全屏布局 (84KB)
├── Stats.tsx           # 统计显示 (152KB)
├── StatusLine.tsx      # 状态栏 (49KB)
├── ModelPicker.tsx     # 模型选择 (54KB)
├── ThemePicker.tsx     # 主题选择 (35KB)
├── Markdown.tsx        # Markdown 渲染 (28KB)
├── AutoUpdater.tsx     # 自动更新 (30KB)
├── TreeSelect.tsx      # 树形选择
├── OrderedList.tsx     # 有序列表
├── diff/               # Diff 显示组件
├── messages/           # 消息相关组件
├── permissions/        # 权限对话框
├── settings/           # 设置对话框
├── design-system/      # 设计系统
├── mcp/                # MCP UI
└── wizard/             # 向导对话框
```

## 核心组件

### Messages.tsx (147KB)

消息显示核心组件：

```typescript
import { Messages } from './components/Messages.tsx'

// 渲染消息列表
<Messages
  messages={messageList}
  onSelectMessage={handleSelect}
  onEditMessage={handleEdit}
/>
```

### VirtualMessageList.tsx (148KB)

虚拟化消息列表，处理大量消息：

```typescript
import { VirtualMessageList } from './components/VirtualMessageList.tsx'

<VirtualMessageList
  messages={messages}
  itemHeight={estimateHeight}
  overscan={5}
  onScroll={handleScroll}
/>
```

### StatusLine.tsx (49KB)

底部状态栏：

```typescript
import { StatusLine } from './components/StatusLine.tsx'

<StatusLine
  model="claude-3-sonnet-20240229"
  tokens={1234}
  cost={0.05}
  connectionStatus="connected"
/>
```

### Markdown.tsx (28KB)

Markdown 渲染：

```typescript
import { Markdown } from './components/Markdown.tsx'

<Markdown
  content="# Hello\n\nThis is **bold**"
  onLinkClick={handleLink}
  onCodeCopy={handleCopy}
/>
```

## 消息系统

### MessageRow.tsx

单条消息渲染：

```typescript
interface MessageRowProps {
  message: Message
  isSelected?: boolean
  isEditing?: boolean
  showTimestamp?: boolean
  onEdit?: (id: string) => void
  onDelete?: (id: string) => void
  onCopy?: (content: string) => void
}
```

### MessageSelector.tsx

消息选择和搜索：

```typescript
<MessageSelector
  messages={allMessages}
  onSelect={handleSelect}
  onMultiSelect={handleMultiSelect}
  filter="search term"
  filterType="content" // content | author | date
/>
```

## 对话框

### Feedback.tsx

用户反馈收集：

```typescript
<Feedback
  type="thumbs" // thumbs | stars | text
  onSubmit={handleFeedback}
  visible={showFeedback}
/>
```

### 设置对话框

```typescript
import { SettingsDialog } from './components/settings/'

<SettingsDialog
  tab="general" // general | appearance | shortcuts | advanced
  onSave={handleSave}
  onClose={handleClose}
/>
```

## Diff 显示

### DiffView.tsx

代码差异显示：

```typescript
import { DiffView } from './components/diff/'

<DiffView
  oldContent={original}
  newContent={modified}
  language="typescript"
  viewMode="split" // split | unified
/>
```

## 设计系统

### Button.tsx

```typescript
import { Button } from './components/design-system/'

<Button
  variant="primary" // primary | secondary | ghost
  size="md" // sm | md | lg
  disabled={false}
  onClick={handleClick}
>
  Click me
</Button>
```

### Input.tsx

```typescript
<Input
  value={text}
  placeholder="Enter text"
  error={errorMessage}
  onChange={handleChange}
  onSubmit={handleSubmit}
/>
```

## 相关文件

| 文件 | 说明 |
|------|------|
| `src/screens/REPL.tsx` | REPL 屏幕 |
| `src/context/` | React Context |
| `src/hooks/` | 自定义 Hooks |
| `src/ink/` | 终端渲染 |
