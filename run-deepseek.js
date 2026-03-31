#!/usr/bin/env bun
process.env.DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY || 'sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx'
process.env.CLAUDE_CODE_FORCE_INTERACTIVE = '1'
process.env.CLAUDE_CODE_GIT_BASH_PATH = process.env.CLAUDE_CODE_GIT_BASH_PATH || 'D:\\software\\Git\\bin\\bash.exe'
const { main } = await import('./src/main.tsx')
await main()