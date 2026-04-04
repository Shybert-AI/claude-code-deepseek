#!/usr/bin/env bun
/**
 * Claude Code Config UI (集成版)
 * 使用现有UI模板，集成Claude Code后端
 * 
 * 使用方法:
 *   bun run external_tools/config_server_integrated.cjs
 *   访问 http://localhost:3456
 */

import { readFile } from 'fs/promises'
import { join, dirname, basename, extname } from 'path'
import { existsSync } from 'fs'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const UI_DIR = join(__dirname, 'ui')
const TEMPLATES_DIR = join(UI_DIR, 'templates')
const STATIC_DIR = join(UI_DIR, 'static')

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

// 读取模板文件
async function getIndexHTML() {
    const templatePath = join(TEMPLATES_DIR, 'index.html')
    let html = await readFile(templatePath, 'utf-8')
    
    // 获取工作目录文件列表
    const workspaceDir = join(process.cwd(), 'workspace')
    let files = []
    try {
        if (existsSync(workspaceDir)) {
            files = (await import('fs/promises')).readdirSync(workspaceDir)
        }
    } catch (err) {
        console.log('No workspace directory:', err.message)
    }
    
    // 替换模板变量
    let fileListHTML = ''
    for (const file of files) {
        const extension = extname(file).toLowerCase()
        const icon = FILE_ICONS[extension] || FILE_ICONS.default
        fileListHTML += `<li><a href="/file/${file}" >${icon} ${file}</a></li>`
    }
    
    // 移除模板语法，插入实际内容
    html = html.replace(/{% for file in files %}([\s\S]*?){% endfor %}/g, fileListHTML)
    html = html.replace(/{% set FILE_ICONS = {[\s\S]*?} %}/, '')
    html = html.replace(/hljs\.highlightAll\(\);\s*/, 'hljs.highlightAll();')
    
    return html
}

// Claude Code API 客户端
class ClaudeCodeAPI {
    constructor() {
        // 这里需要集成Claude Code的API
        console.log('ClaudeCodeAPI initialized')
    }
    
    async chatStream(message) {
        // 模拟API响应
        return new ReadableStream({
            start(controller) {
                controller.enqueue('你好！我是Claude Code助手。\n')
                controller.enqueue('这是一个集成测试消息。\n')
                controller.enqueue('您刚才说: ' + message + '\n')
                setTimeout(() => controller.close(), 100)
            }
        })
    }
    
    async getSettings() {
        // 获取用户设置
        const home = (await import('os')).homedir()
        const settingsPath = join(home, '.claude', 'settings.json')
        try {
            if (existsSync(settingsPath)) {
                const data = await readFile(settingsPath, 'utf-8')
                return JSON.parse(data)
            }
        } catch (err) {}
        return { user: { env: {} } }
    }
    
    async saveSettings(settings) {
        // 保存用户设置
        const fs = await import('fs')
        const home = (await import('os')).homedir()
        const settingsPath = join(home, '.claude', 'settings.json')
        const dir = dirname(settingsPath)
        
        if (!existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true })
        }
        
        await fs.promises.writeFile(settingsPath, JSON.stringify(settings, null, 2))
        return { ok: true }
    }
}

const api = new ClaudeCodeAPI()

// 创建Bun服务器
const server = Bun.serve({
    port: 3456,
    hostname: '0.0.0.0',
    
    async fetch(req) {
        const url = new URL(req.url)
        
        // API路由
        if (url.pathname.startsWith('/api/')) {
            return handleAPI(url, req)
        }
        
        // 静态文件
        if (url.pathname.startsWith('/static/')) {
            const filePath = join(UI_DIR, url.pathname)
            if (existsSync(filePath)) {
                return new Response(Bun.file(filePath))
            }
            return new Response('Not found', { status: 404 })
        }
        
        // 文件预览
        if (url.pathname.startsWith('/file/')) {
            const filename = url.pathname.substring('/file/'.length)
            const filePath = join(process.cwd(), 'workspace', filename)
            
            if (existsSync(filePath)) {
                const file = Bun.file(filePath)
                const mimeType = (await import('mime-types')).lookup(filename) || 'text/plain'
                
                if (mimeType.startsWith('text/')) {
                    const content = await file.text()
                    // 简单文本预览
                    return new Response(`<pre>${content}</pre>`, {
                        headers: { 'Content-Type': 'text/html' }
                    })
                }
                
                return new Response(file)
            }
            return new Response('File not found', { status: 404 })
        }
        
        // 主页面
        const html = await getIndexHTML()
        return new Response(html, {
            headers: { 'Content-Type': 'text/html; charset=utf-8' }
        })
    },
    
    error(error) {
        console.error('Server error:', error)
        return new Response('Internal Server Error', { status: 500 })
    }
})

// 处理API请求
async function handleAPI(url, req) {
    const path = url.pathname.substring('/api/'.length)
    
    switch (path) {
        case 'chat-stream':
            if (req.method === 'POST') {
                const data = await req.json()
                const stream = await api.chatStream(data.message)
                
                return new Response(stream, {
                    headers: {
                        'Content-Type': 'text/event-stream',
                        'Cache-Control': 'no-cache',
                        'Connection': 'keep-alive'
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
            if (req.method === 'GET') {
                const mcpPath = join(process.cwd(), '.mcp.json')
                let mcp = {}
                try {
                    if (existsSync(mcpPath)) {
                        mcp = JSON.parse(await readFile(mcpPath, 'utf-8'))
                    }
                } catch (err) {}
                return Response.json(mcp)
            } else if (req.method === 'POST') {
                const data = await req.json()
                const mcpPath = join(process.cwd(), '.mcp.json')
                await Bun.write(mcpPath, JSON.stringify(data, null, 2))
                return Response.json({ ok: true })
            }
            break
            
        case 'agents':
            return Response.json([])
            
        case 'skills':
            return Response.json([])
            
        case 'claudemd':
            if (req.method === 'GET') {
                const mdPath = join(process.cwd(), '.claude', 'CLAUDE.md')
                let content = ''
                try {
                    if (existsSync(mdPath)) {
                        content = await readFile(mdPath, 'utf-8')
                    }
                } catch (err) {}
                return Response.json({ claudeMd: content })
            } else if (req.method === 'POST') {
                const data = await req.json()
                const mdPath = join(process.cwd(), '.claude', 'CLAUDE.md')
                const dir = dirname(mdPath)
                
                if (!existsSync(dir)) {
                    (await import('fs')).mkdirSync(dir, { recursive: true })
                }
                
                await Bun.write(mdPath, data.content || '')
                return Response.json({ ok: true })
            }
            break
    }
    
    return new Response('API not found', { status: 404 })
}

console.log(`🚀 Claude Code Config UI (集成版)
📁 UI目录: ${UI_DIR}
🌐 访问地址: http://localhost:${server.port}
📊 工作目录: ${process.cwd()}`)

process.on('SIGINT', () => {
    console.log('\n正在关闭服务器...')
    server.stop()
    process.exit(0)
})