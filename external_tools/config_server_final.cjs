#!/usr/bin/env bun
/**
 * Claude Code Config UI (最终版)
 * 集成现有UI，连接Claude Code后端
 */

import { readFile, readdir, stat } from 'fs/promises'
import { join, dirname, extname, basename } from 'path'
import { existsSync, createReadStream } from 'fs'
import { fileURLToPath } from 'url'

// 加载 .env 配置文件
const fs = require('fs')
const path = require('path')
const envPath = path.join(__dirname, '..', '.env')
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf-8')
  envContent.split('\n').forEach(line => {
    line = line.trim()
    if (line && !line.startsWith('#')) {
      const [key, ...valueParts] = line.split('=')
      if (key && valueParts.length > 0) {
        const value = valueParts.join('=').trim()
        if (!process.env[key]) {
          process.env[key] = value
        }
      }
    }
  })
}

const __dirname = dirname(fileURLToPath(import.meta.url))
const UI_DIR = join(__dirname, 'ui')
const TEMPLATES_DIR = join(UI_DIR, 'templates')
const STATIC_DIR = join(UI_DIR, 'static')

// 定义MACRO全局变量（Claude Code构建时注入）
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

// 文件图标映射
const FILE_ICONS = {
    'directory': '📁',
    'default': '📄',
    '.py': '🐍',
    '.js': '🚀',
    '.ts': '🟦',
    '.java': '☕',
    '.c': '🔧',
    '.cpp': '🔩',
    '.cs': 'Ⓜ️',
    '.go': '🐹',
    '.rs': '🦀',
    '.html': '🌐',
    '.htm': '🌐',
    '.css': '🎨',
    '.scss': '🎀',
    '.less': '🟣',
    '.md': '📝',
    '.json': '📦',
    '.xml': '📜',
    '.csv': '📊',
    '.xlsx': '📈',
    '.xls': '📉',
    '.doc': '📃',
    '.docx': '📑',
    '.ppt': '📽️',
    '.pptx': '🎞️',
    '.pdf': '📚',
    '.png': '🖼️',
    '.jpg': '🌅',
    '.jpeg': '🌄',
    '.gif': '🎆',
    '.mp4': '🎥',
    '.mp3': '🎵',
    '.exe': '⚙️',
    '.bat': '🖥️',
    '.sh': '📟',
    '.zip': '🗜️',
    '.rar': '🎒',
    '.tar': '📦',
    '.gz': '⛑️',
    '.yml': '⚙️',
    '.yaml': '⚙️',
    '.toml': '⚙️',
    '.ini': '⚙️',
    '.sql': '🗃️',
    '.log': '📰',
    '.lock': '🔒'
}

// Claude Code API 集成
class ClaudeCodeAPIIntegration {
    constructor() {
        console.log('ClaudeCodeAPI 初始化...')
        this.isInitialized = false
        this.initializationPromise = null
    }
    
    // 初始化Claude Code环境
    async initialize() {
        if (this.isInitialized) return
        
        if (!this.initializationPromise) {
            this.initializationPromise = (async () => {
                try {
                    console.log('正在初始化Claude Code环境...')
                    
                    // 设置必要的环境变量（已在 .env 中配置）
                    // 不再设置默认值，强制要求用户配置 .env
                    
                    // 动态导入ES模块
                    const { init } = await import('../src/entrypoints/init.js')
                    
                    // 初始化Claude Code
                    await init()
                    
                    console.log('Claude Code环境初始化完成')
                    this.isInitialized = true
                } catch (error) {
                    console.error('Claude Code初始化失败:', error)
                    throw error
                }
            })()
        }
        
        return this.initializationPromise
    }
    
    // 聊天流式API - 简单问题用DeepSeek API，代码生成用子进程
    async chatStream(message) {
        return new ReadableStream({
            start: async (controller) => {
                let isClosed = false
                
                const safeEnqueue = (text) => {
                    if (isClosed) return
                    try {
                        controller.enqueue(text)
                    } catch (err) {
                        if (err.code !== 'ERR_INVALID_STATE') {
                            console.error('控制器写入错误:', err)
                        }
                        isClosed = true
                    }
                }
                
                const safeClose = () => {
                    if (isClosed) return
                    controller.close()
                    isClosed = true
                }
                
                try {
                    console.log(`正在处理聊天请求: "${message}"`)
                    
                    // 目前统一使用DeepSeek API
                    await this.handleSimpleChat(message, safeEnqueue, safeClose)
                    
                } catch (error) {
                    console.error('Chat stream error:', error)
                    safeEnqueue(`❌ API错误: ${error.message}\n`)
                    safeClose()
                }
            }
        })
    }
    
    // 处理简单对话 - 使用DeepSeek API
    async handleSimpleChat(message, safeEnqueue, safeClose) {
        const https = require('https')
        const apiKey = process.env.DEEPSEEK_API_KEY
        
        const postData = JSON.stringify({
            model: 'deepseek-chat',
            messages: [
                { role: 'system', content: 'You are Claude Code, a helpful AI assistant.' },
                { role: 'user', content: message }
            ],
            stream: true,
            max_tokens: 1024,
            temperature: 0.7
        })
        
        const options = {
            hostname: 'api.deepseek.com',
            path: '/v1/chat/completions',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            }
        }
        
        safeEnqueue('🤖 正在回答...\n\n')
        
        const req = https.request(options, (res) => {
            let data = ''
            
            res.on('data', (chunk) => {
                data += chunk
                const lines = data.split('\n')
                data = lines.pop()
                
                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        const jsonStr = line.substring(6)
                        if (jsonStr === '[DONE]') {
                            safeEnqueue('\n\n✅ 回答完成\n')
                            safeClose()
                            return
                        }
                        try {
                            const json = JSON.parse(jsonStr)
                            const content = json.choices?.[0]?.delta?.content
                            if (content) {
                                safeEnqueue(content)
                            }
                        } catch (e) {}
                    }
                }
            })
            
            res.on('end', () => {
                safeEnqueue('\n\n✅ 回答完成\n')
                safeClose()
            })
        })
        
        req.on('error', (e) => {
            safeEnqueue(`❌ API错误: ${e.message}\n`)
            safeClose()
        })
        
        req.write(postData)
        req.end()
    }
    
    // 处理代码生成 - 使用子进程
    async handleCodeGeneration(message, safeEnqueue, safeClose) {
        const { spawn } = require('child_process')
        const { writeFileSync, unlinkSync } = require('fs')
        const bunPath = process.env.CLAUDE_CODE_BUN_PATH || (process.platform === 'win32' ? 'bun.cmd' : 'bun')
        const projectRoot = path.join(__dirname, '..')
        
        const env = {
            ...process.env,
            DEEPSEEK_API_KEY: process.env.DEEPSEEK_API_KEY,
            CLAUDE_CODE_GIT_BASH_PATH: process.env.CLAUDE_CODE_GIT_BASH_PATH
        }
        
        // 使用shell=false + 用环境变量传递消息（不用--print）
        const bunExe = process.env.CLAUDE_CODE_BUN_PATH || 'bun.cmd'
        
        // 通过环境变量传递消息
        const envWithMsg = {
            ...env,
            CLAUDE_CODE_USER_PROMPT: message
        }
        
        const child = spawn(bunExe, ['run', 'run.js', '--print'], {
            cwd: projectRoot,
            env: envWithMsg,
            shell: false,
            stdio: ['pipe', 'pipe', 'pipe']
        })
        
        child.stdout.on('data', (data) => {
            safeEnqueue(data.toString('utf-8'))
        })
        
        child.stderr.on('data', (data) => {
            safeEnqueue(`[错误] ${data.toString('utf-8')}`)
        })
        
        child.on('close', (code) => {
            safeEnqueue(`\n🔚 对话结束 (退出码: ${code})\n`)
            safeClose()
        })
        
        child.on('error', (err) => {
            safeEnqueue(`❌ 错误: ${err.message}\n`)
            safeClose()
        })
        
        // 10分钟超时
        setTimeout(() => {
            if (!child.killed) {
                child.kill('SIGTERM')
                safeEnqueue('\n⏰ 请求超时（10分钟），已终止\n')
                safeClose()
            }
        }, 600000)
    }
    
    // 回退到子进程方式
    async fallbackToChildProcess(message, safeEnqueue, safeClose) {
        const { spawn } = require('child_process')
        const bunPath = process.env.CLAUDE_CODE_BUN_PATH || (process.platform === 'win32' ? 'bun.cmd' : 'bun')
        
        // 设置环境变量
        const env = {
            ...process.env,
            DEEPSEEK_API_KEY: process.env.DEEPSEEK_API_KEY || '',
            CLAUDE_CODE_USER_PROMPT: message,
            CLAUDE_CODE_GIT_BASH_PATH: process.env.CLAUDE_CODE_GIT_BASH_PATH
        }
        
        // 启动Claude Code进程 - 使用echo管道输入
        const projectRoot = join(process.cwd(), '..')
        const escapedMsg = message.replace(/"/g, '\\"')
        const cmd = `echo "${escapedMsg}" | "${bunPath}" run "run.js" --print`
        
        const child = spawn(cmd, {
            cwd: projectRoot,
            env,
            shell: true,
            stdio: ['pipe', 'pipe', 'pipe']
        })
        
        // 处理标准输出
        child.stdout.on('data', (data) => {
            const text = data.toString('utf-8')
            safeEnqueue(text)
        })
        
        // 处理标准错误
        child.stderr.on('data', (data) => {
            const text = data.toString('utf-8')
            safeEnqueue(`[错误] ${text}`)
        })
        
        // 进程结束
        child.on('close', (code) => {
            console.log(`Claude Code进程退出，代码: ${code}`)
            safeEnqueue(`\n\n🔚 对话结束 (退出码: ${code})\n`)
            safeClose()
        })
        
        // 错误处理
        child.on('error', (err) => {
            console.error('子进程错误:', err)
            safeEnqueue(`❌ 错误: ${err.message}\n`)
            safeClose()
        })
        
        // 超时处理
        setTimeout(() => {
            if (!child.killed) {
                child.kill('SIGTERM')
                safeEnqueue('\n⏰ 请求超时，已终止\n')
                safeClose()
            }
        }, 30000) // 30秒超时
        
        // 等待进程结束
        return new Promise((resolve) => {
            child.on('close', resolve)
        })
    }
    
    // 获取设置
    async getSettings() {
        
        try {
            const os = await import('os')
            const path = await import('path')
            const home = os.homedir()
            const settingsPath = path.join(home, '.claude', 'settings.json')
            
            if (existsSync(settingsPath)) {
                const data = await readFile(settingsPath, 'utf-8')
                const settings = JSON.parse(data)
                
                // 确保有默认结构
                if (!settings.user) settings.user = {}
                if (!settings.user.env) settings.user.env = {}
                
                return settings
            }
        } catch (err) {
            console.error('读取设置错误:', err)
        }
        
        return { 
            user: { 
                env: {
                    DEEPSEEK_API_KEY: process.env.DEEPSEEK_API_KEY || '',
                    ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY || ''
                }
            }
        }
    }
    
    // 保存设置
    async saveSettings(settings) {
        try {
            const os = await import('os')
            const fs = await import('fs')
            const path = await import('path')
            const home = os.homedir()
            const settingsPath = path.join(home, '.claude', 'settings.json')
            const dir = path.dirname(settingsPath)
            
            if (!existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true })
            }
            
            await Bun.write(settingsPath, JSON.stringify(settings, null, 2))
            return { ok: true, message: '设置已保存' }
        } catch (err) {
            console.error('保存设置错误:', err)
            return { ok: false, error: err.message }
        }
    }
}

const api = new ClaudeCodeAPIIntegration()

// 主服务器
const server = Bun.serve({
    port: 3460,
    hostname: '0.0.0.0',
    idleTimeout: 255,  // 最大255秒
    
    async fetch(req) {
        const url = new URL(req.url)
        
        // 流式API不做额外处理，其他请求使用默认超时
        
        // API路由
        if (url.pathname.startsWith('/api/')) {
            return handleAPI(url, req)
        }
        
        // 静态文件
        if (url.pathname.startsWith('/static/')) {
            const pathParts = url.pathname.split('/')
            const filename = pathParts[pathParts.length - 1]
            
            // 搜索多个目录
            const searchPaths = [
                join(UI_DIR, 'static', filename),
                join(UI_DIR, 'css', filename),
                join(UI_DIR, 'js', filename)
            ]
            
            for (const filePath of searchPaths) {
                if (existsSync(filePath)) {
                    const file = Bun.file(filePath)
                    return new Response(file)
                }
            }
            return new Response('文件未找到', { status: 404 })
        }
        
        // 文件预览
        if (url.pathname.startsWith('/file/')) {
            const filename = decodeURIComponent(url.pathname.substring('/file/'.length))
            const workspaceDir = path.join(__dirname, '..', process.env.WORKSPACE_DIR || 'workspace')
            const filePath = join(workspaceDir, filename)
            
            if (existsSync(filePath)) {
                try {
                    const stats = await stat(filePath)
                    if (stats.isDirectory()) {
                        // 如果是目录，列出文件
                        const files = await readdir(filePath)
                        let html = `<h1>目录: ${filename}</h1><ul>`
                        for (const file of files) {
                            const fullPath = join(filename, file)
                            const isDir = (await stat(join(workspaceDir, fullPath))).isDirectory()
                            const icon = isDir ? FILE_ICONS.directory : 
                                        FILE_ICONS[extname(file).toLowerCase()] || FILE_ICONS.default
                            html += `<li><a href="/file/${encodeURIComponent(fullPath)}">${icon} ${file}</a></li>`
                        }
                        html += '</ul>'
                        return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
                    }
                    
                    // 如果是文件，尝试读取
                    const mimeType = await getMimeType(filename)
                    const file = Bun.file(filePath)
                    
                    // 代码文件使用语法高亮
                    const codeExts = ['js', 'ts', 'jsx', 'tsx', 'py', 'html', 'css', 'json', 'md', 'txt', 'sh', 'yaml', 'yml', 'c', 'cpp', 'java', 'go', 'rs']
                    const ext = filename.split('.').pop().toLowerCase()
                    
                    if (codeExts.includes(ext) || mimeType.startsWith('text/')) {
                        const content = await file.text()
                        const html = getCodeViewerHTML(filename, content)
                        return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
                    }
                    
                    // Excel 文件使用 SheetJS 预览
                    if (ext === 'xlsx' || ext === 'xls') {
                        const binaryData = await file.arrayBuffer()
                        const html = getExcelViewerHTML(filename, new Uint8Array(binaryData))
                        return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
                    }
                    
                    // PPTX 文件使用 pptxjs 预览（base64方式）
                    if (ext === 'pptx') {
                        const html = await getPPTXViewerHTML(filename)
                        return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
                    }
                    
                    // 其他文件直接返回
                    return new Response(file)
                } catch (err) {
                    return new Response(`错误: ${err.message}`, { status: 500 })
                }
            }
            return new Response('文件未找到', { status: 404 })
        }
        
        // 主页面 - 读取并处理index.html模板
        try {
            const templatePath = join(TEMPLATES_DIR, 'index.html')
            let html = await readFile(templatePath, 'utf-8')
            
            // 处理模板语法
            // 1. 移除模板变量定义
            html = html.replace(/{% set FILE_ICONS = \{[\s\S]*?\} %}/g, '')
            
            // 2. 获取工作目录文件列表并生成HTML
            const workspaceDir = path.join(__dirname, '..', process.env.WORKSPACE_DIR || 'workspace')
            let filesHTML = ''
            
            if (existsSync(workspaceDir)) {
                const files = await readdir(workspaceDir)
                for (const file of files) {
                    const fullPath = join(workspaceDir, file)
                    const stats = await stat(fullPath)
                    const isDir = stats.isDirectory()
                    
                    if (isDir) {
                        // 目录 - 显示为可展开的文件夹
                        const encodedFile = encodeURIComponent(file)
                        filesHTML += `<li class="directory-item" data-dir="${file}">
                            <a href="#" onclick="toggleDirectory('${file}'); return false;">
                                <span class="file-icon">📁</span>
                                <span class="file-name">${file}</span>
                                <span class="dir-toggle"><i class="fas fa-chevron-right"></i></span>
                            </a>
                            <ul class="directory-children" id="dir-${file.replace(/\//g, '_')}" style="display: none;"></ul>
                        </li>`
                    } else {
                        // 文件
                        const extension = extname(file).toLowerCase()
                        const icon = FILE_ICONS[extension] || FILE_ICONS.default
                        const encodedFile = encodeURIComponent(file)
                        filesHTML += `<li data-file="${file}">
                            <a href="/file/${encodedFile}">
                                <span class="file-icon">${icon}</span>
                                <span class="file-name">${file}</span>
                            </a>
                        </li>`
                    }
                }
            } else {
                filesHTML = '<li>📁 <a href="#" onclick="alert(\'请创建workspace目录\')">无文件 (点击创建workspace目录)</a></li>'
            }
            
            // 3. 替换模板循环
            html = html.replace(/{% for file in files %}[\s\S]*?{% endfor %}/g, filesHTML)
            
            // 4. 移除其他模板语法
            html = html.replace(/\{\{.*?\}\}/g, '')
            html = html.replace(/\{%[\s\S]*?%\}/g, '')
            
            return new Response(html, {
                headers: { 
                    'Content-Type': 'text/html; charset=utf-8',
                    'Cache-Control': 'no-cache'
                }
            })
        } catch (error) {
            return new Response(`页面加载错误: ${error.message}`, { status: 500 })
        }
    },
    
    error(error) {
        console.error('服务器错误:', error)
        return new Response('内部服务器错误', { status: 500 })
    }
})

// MIME类型检测
async function getMimeType(filename) {
    try {
        const mime = await import('mime-types')
        const mimeType = mime.lookup(filename) || 'application/octet-stream'
        return mimeType
    } catch {
        return 'application/octet-stream'
    }
}

// 代码文件预览（带语法高亮）
function getCodeViewerHTML(filename, content) {
    const ext = filename.split('.').pop().toLowerCase()
    const langMap = {
        'js': 'javascript',
        'ts': 'typescript',
        'jsx': 'javascript',
        'tsx': 'typescript',
        'py': 'python',
        'html': 'html',
        'css': 'css',
        'json': 'json',
        'md': 'markdown',
        'txt': 'text',
        'sh': 'bash',
        'yaml': 'yaml',
        'yml': 'yaml'
    }
    const lang = langMap[ext] || 'text'
    
    // 转义 HTML 特殊字符
    const escapedContent = content
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
    
    return `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>${filename}</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.7.0/styles/github.min.css">
    <script src="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.7.0/highlight.min.js"></script>
    <style>
        body { margin: 0; padding: 20px; background: #1e293b; color: #f8fafc; font-family: 'JetBrains Mono', monospace; }
        pre { margin: 0; padding: 0; }
        code { font-size: 14px; line-height: 1.5; }
        .header { position: fixed; top: 0; left: 0; right: 0; background: #0f172a; padding: 10px 20px; border-bottom: 1px solid #334155; display: flex; align-items: center; gap: 10px; }
        .filename { color: #f8fafc; font-weight: 500; }
        .lang-badge { background: #6366f1; color: white; padding: 2px 8px; border-radius: 4px; font-size: 12px; }
        .content { padding-top: 50px; }
    </style>
</head>
<body>
    <div class="header">
        <span class="filename">${filename}</span>
        <span class="lang-badge">${lang}</span>
    </div>
    <div class="content">
        <pre><code class="language-${lang}">${escapedContent}</code></pre>
    </div>
    <script>hljs.highlightAll();</script>
</body>
</html>`
}

// Excel 文件预览（使用 SheetJS）
function getExcelViewerHTML(filename, binaryData) {
    return `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>${filename}</title>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"></script>
    <style>
        body { margin: 0; padding: 20px; background: #1e293b; color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
        .header { position: fixed; top: 0; left: 0; right: 0; background: #0f172a; padding: 10px 20px; border-bottom: 1px solid #334155; display: flex; align-items: center; gap: 10px; }
        .filename { color: #f8fafc; font-weight: 500; }
        .excel-badge { background: #10b981; color: white; padding: 2px 8px; border-radius: 4px; font-size: 12px; }
        .content { padding-top: 60px; }
        table { border-collapse: collapse; width: 100%; margin-top: 20px; }
        th, td { border: 1px solid #334155; padding: 8px 12px; text-align: left; }
        th { background: #334155; color: #f8fafc; }
        td { background: #1e293b; }
        tr:hover td { background: #334155; }
        .sheet-tab { margin: 20px 0; }
        .sheet-btn { background: #6366f1; color: white; border: none; padding: 8px 16px; border-radius: 6px; cursor: pointer; margin-right: 8px; }
        .sheet-btn:hover { background: #4f46e5; }
    </style>
</head>
<body>
    <div class="header">
        <span class="filename">${filename}</span>
        <span class="excel-badge">Excel</span>
    </div>
    <div class="content" id="content">
        <p>加载中...</p>
    </div>
    <script>
        try {
            const data = new Uint8Array(${JSON.stringify(Array.from(binaryData))});
            const workbook = XLSX.read(data, { type: 'array' });
            
            let html = '<div class="sheet-tab">';
            workbook.SheetNames.forEach((name, i) => {
                html += '<button class="sheet-btn" onclick="showSheet(' + i + ')">' + name + '</button>';
            });
            html += '</div>';
            
            workbook.SheetNames.forEach((name, i) => {
                const sheet = workbook.Sheets[name];
                const tableHtml = XLSX.utils.sheet_to_html(sheet, { id: 'sheet-' + i, style: 'display:' + (i === 0 ? 'block' : 'none') });
                html += '<div id="sheet-container-' + i + '">' + tableHtml + '</div>';
            });
            
            document.getElementById('content').innerHTML = html;
            
            window.showSheet = function(index) {
                for (let i = 0; i < workbook.SheetNames.length; i++) {
                    document.getElementById('sheet-' + i).style.display = (i === index) ? 'block' : 'none';
                }
            };
        } catch (e) {
            document.getElementById('content').innerHTML = '<p style="color: #ef4444;">预览失败: ' + e.message + '</p>';
        }
    </script>
</body>
</html>`
}

// PPTX 文件预览（使用 pptxjs）
async function getPPTXViewerHTML(filename) {
    const filePath = join(process.cwd(), 'workspace', filename)
    const fileData = await readFile(filePath)
    console.log('PPTX file size:', fileData.length)
    
    // 转换为 base64
    const base64 = fileData.toString('base64')
    
    return `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>${filename}</title>
    <link rel="stylesheet" href="/static/pptxjs.css">
    <script src="https://cdnjs.cloudflare.com/ajax/libs/jszip/2.6.1/jszip.min.js"></script>
    <script src="/static/jquery-1.11.3.min.js"></script>
    <script src="/static/d3.min.js"></script>
    <script src="/static/filereader.js"></script>
    <script src="/static/pptxjs.min.js"></script>
    <script src="/static/divs2slides.min.js"></script>
    <style>
        body { margin: 0; padding: 20px; background: #1e293b; box-sizing: border-box; }
        .header { position: fixed; top: 0; left: 0; right: 0; background: #0f172a; padding: 10px 20px; border-bottom: 1px solid #334155; display: flex; align-items: center; gap: 10px; z-index: 1000; }
        .filename { color: #f8fafc; font-weight: 500; }
        .ppt-badge { background: #f59e0b; color: white; padding: 2px 8px; border-radius: 4px; font-size: 12px; }
        .loading { color: #666; }
        .ppt-container { 
            width: 100%; 
            height: calc(100vh - 60px); 
            margin-top: 50px;
            display: flex; 
            justify-content: center; 
            align-items: flex-start; 
            background: #f8f9fa; 
            overflow: auto; 
            padding: 20px;
            box-sizing: border-box;
        }
    </style>
</head>
<body>
    <div class="header">
        <span class="filename">${filename}</span>
        <span class="ppt-badge">PPTX</span>
    </div>
    <div class="ppt-container" id="result">
        <p class="loading">正在解析PPTX文件...</p>
    </div>
    <script>
        var base64Data = '${base64}';
        
        setTimeout(function() {
            if (typeof $.fn.pptxToHtml !== 'undefined') {
                $('#result').pptxToHtml({
                    pptxFileUrl: 'data:application/vnd.openxmlformats-officedocument.presentationml.presentation;base64,' + base64Data,
                    slideMode: true,
                    keyBoardShortCut: true,
                    slideModeConfig: {
                        first: 1,
                        nav: true,
                        navTxtColor: "#409eff",
                        navNextTxt: "→",
                        navPrevTxt: "←",
                        showPlayPauseBtn: true,
                        showSlideNum: true,
                        showTotalSlideNum: true,
                        background: "#f8f9fa",
                        transition: "fade",
                        transitionTime: 0.5,
                        loop: false
                    }
                });
            } else {
                document.getElementById('result').innerHTML = '<p style="color: red;">pptxjs库未加载</p>';
            }
        }, 1000);
    </script>
</body>
</html>`
}

// API处理器
async function handleAPI(url, req) {
    const path = url.pathname.substring('/api/'.length)
    
    try {
        switch (path) {
            case 'chat-stream':
                if (req.method === 'POST') {
                    const data = await req.json()
                    console.log(`收到聊天请求: "${data.message}"`)
                    
                    const stream = await api.chatStream(data.message)
                    
                    return new Response(stream, {
                        headers: {
                            'Content-Type': 'text/plain; charset=utf-8',
                            'Cache-Control': 'no-cache',
                            'Connection': 'keep-alive',
                            'X-Accel-Buffering': 'no' // 禁用nginx缓冲
                        }
                    })
                }
                break
                
            case 'settings':
                if (req.method === 'GET') {
                    const settings = await api.getSettings()
                    return Response.json(settings)
                } else if (req.method === 'POST') {
                    const data = await req.json()
                    const result = await api.saveSettings(data.settings || data)
                    return Response.json(result)
                }
                break
                
            case 'mcp':
                const mcpPath = join(process.cwd(), '.mcp.json')
                if (req.method === 'GET') {
                    let mcp = {}
                    try {
                        if (existsSync(mcpPath)) {
                            mcp = JSON.parse(await readFile(mcpPath, 'utf-8'))
                        }
                    } catch (err) {}
                    return Response.json(mcp)
                } else if (req.method === 'POST') {
                    const data = await req.json()
                    await Bun.write(mcpPath, JSON.stringify(data, null, 2))
                    return Response.json({ ok: true })
                }
                break
                
            case 'agents':
                return Response.json([])
                
            case 'skills':
                return Response.json([])
                
            case 'claudemd':
                const mdPath = join(process.cwd(), '.claude', 'CLAUDE.md')
                if (req.method === 'GET') {
                    let content = ''
                    try {
                        if (existsSync(mdPath)) {
                            content = await readFile(mdPath, 'utf-8')
                        }
                    } catch (err) {}
                    return Response.json({ claudeMd: content })
                } else if (req.method === 'POST') {
                    const data = await req.json()
                    const dir = dirname(mdPath)
                    
                    if (!existsSync(dir)) {
                        (await import('fs')).mkdirSync(dir, { recursive: true })
                    }
                    
                    await Bun.write(mdPath, data.content || '')
                    return Response.json({ ok: true })
                }
                break
                
            case 'files':
                // 列出workspace目录文件 - 使用正确的项目根目录
                const workspaceDir = path.join(__dirname, '..', process.env.WORKSPACE_DIR || 'workspace')
                if (!existsSync(workspaceDir)) {
                    return Response.json({ files: [] })
                }
                
                const files = await readdir(workspaceDir)
                return Response.json({ files })
            
            case 'list-dir':
                // 列出指定目录的内容
                const dirParam = url.searchParams.get('dir')
                
                if (!dirParam) {
                    return Response.json({ files: [] })
                }
                
                const wsDir = path.join(__dirname, '..', process.env.WORKSPACE_DIR || 'workspace')
                const targetDir = wsDir + '/' + dirParam
                
                try {
                    if (!existsSync(targetDir) || !(await stat(targetDir)).isDirectory()) {
                        return Response.json({ files: [] })
                    }
                    
                    const dirFiles = await readdir(targetDir)
                    const fullPaths = dirFiles.map(f => dirParam + '/' + f)
                    return Response.json({ files: fullPaths })
                } catch (e) {
                    console.error('list-dir error:', e)
                    return Response.json({ error: e.message }, { status: 500 })
                }
        }
        
        return new Response('API未找到', { status: 404 })
    } catch (error) {
        console.error('API处理错误:', error)
        return Response.json({ error: error.message }, { status: 500 })
    }
}

console.log(`🚀 Claude Code Web UI 已启动!
📁 项目根目录: ${process.cwd()}
🌐 访问地址: http://localhost:${server.port}
🔧 API端点: http://localhost:${server.port}/api/*
📄 静态文件: http://localhost:${server.port}/static/

📝 功能:
  - 文件浏览器 (workspace目录)
  - 聊天界面 (集成Claude Code)
  - 系统设置管理
  - MCP服务器配置

按 Ctrl+C 退出`)

// 优雅关闭
process.on('SIGINT', () => {
    console.log('\n🛑 正在关闭服务器...')
    server.stop()
    console.log('✅ 服务器已关闭')
    process.exit(0)
})