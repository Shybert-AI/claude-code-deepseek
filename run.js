#!/usr/bin/env bun

// 加载 .env 配置文件
const fs = require('fs')
const path = require('path')
const envPath = path.join(__dirname, '.env')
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

// 获取 Bun 路径的辅助函数
function getBunPath() {
  return process.env.CLAUDE_CODE_BUN_PATH || (process.platform === 'win32' ? 'bun.cmd' : 'bun')
}

// 获取 max_tokens 配置
function getMaxTokens() {
  const val = process.env.DEEPSEEK_MAX_TOKENS
  let result = val ? parseInt(val) : 8192
  if (isNaN(result) || result > 8192) result = 8192
  if (result < 1) result = 1
  return result
}

const args = process.argv.slice(2)
let prompt = ''
let printMode = false
let mcpConfig = []
let skipMain = false

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--print' || args[i] === '-p') {
    printMode = true
  } else if (args[i] === '--system-prompt' && args[i + 1]) {
    process.env.CLAUDE_CODE_SYSTEM_PROMPT = args[i + 1]
    i++
  } else if (args[i] === '--mcp-config' && args[i + 1]) {
    mcpConfig.push(args[i + 1])
    i++
  } else if (args[i] === '--config' || args[i] === '-c') {
    console.log('Starting Config UI at http://localhost:3460 ...')
    const { spawn, execSync } = require('child_process')
    const bunPath = getBunPath()
    
    // 杀掉旧的服务器进程 - 使用PowerShell更可靠
    try {
      execSync('powershell -Command "Get-NetTCPConnection -LocalPort 3459 -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }"', { stdio: 'ignore' })
      console.log('已终止旧服务器进程')
    } catch (e) {}
    
    // 延迟一下确保端口释放
    setTimeout(() => {
      const child = spawn(bunPath, ['run', 'external_tools/config_server_final.cjs'], {
        stdio: 'inherit',
        cwd: process.cwd(),
        detached: false,
        shell: true,
      })
      child.on('error', (err) => {
        console.error('Failed to start:', err)
      })
    }, 1000)
    
    await new Promise(() => {})
  } else if (args[i] === '-h' || args[i] === '--help') {
    console.log('Usage: cc [options] "问题"')
    console.log('       cc                    # 交互模式')
    console.log('       cc "你好"            # 交互模式')
    console.log('       cc --print "你好"   # 非交互模式')
    console.log('       cc --config         # 打开 Web 配置界面')
    process.exit(0)
  } else if (!args[i].startsWith('-')) {
    prompt = args.slice(i).join(' ')
    break
  }
}

// 外部工具路径 - 使用 Git Bash 和 Node
const EXTERNAL_BASH = process.env.CLAUDE_CODE_GIT_BASH_PATH
const EXTERNAL_NODE = process.env.CLAUDE_CODE_NODE_PATH

// 工作目录配置 - 默认使用 workspace 目录
const WORKSPACE_DIR = process.env.WORKSPACE_DIR

// 生成项目目录名
function generateProjectName(question) {
  // 提取关键词
  const keywords = []
  
  // 匹配技术栈
  const techMatch = question.match(/(flask|node|react|vue|angular|django|express|nextjs|nuxt)/i)
  if (techMatch) keywords.push(techMatch[1].toLowerCase())
  
  // 匹配项目类型
  const typeMatch = question.match(/(web|api|blog|cms|商城|博客|聊天|todo|任务)/i)
  if (typeMatch) keywords.push(typeMatch[1].toLowerCase())
  
  // 如果没有关键词，使用时间戳
  if (keywords.length === 0) {
    return `project_${Date.now()}`
  }
  
  // 组合关键词 + 时间戳
  return `${keywords.join('_')}_${Date.now()}`
}

// 如果是print模式，检测是否需要创建文件或目录
if (printMode && prompt) {
  // 检测目标路径 - 默认使用 workspace
  let targetDir = WORKSPACE_DIR
  let targetName = ''
  let fileName = ''
  let fileContent = ''
  
  // 从提示中提取目录名称 - 支持多种格式
  const namePatterns = [
    /名称为\s*([a-zA-Z0-9_\-\u4e00-\u9fa5]+)/i,
    /名称\s+([a-zA-Z0-9_\-\u4e00-\u9fa5]+)/i,
    /名称是\s*([a-zA-Z0-9_\-\u4e00-\u9fa5]+)/i,
    /叫\s*([a-zA-Z0-9_\-\u4e00-\u9fa5]+)/i,
    /文件夹[，,]\s*([a-zA-Z0-9_\-\u4e00-\u9fa5]+)/i,
    /目录[，,]\s*([a-zA-Z0-9_\-\u4e00-\u9fa5]+)/i,
    /新建文件夹[，,]\s*([a-zA-Z0-9_\-\u4e00-\u9fa5]+)/i,
    /新建目录[，,]\s*([a-zA-Z0-9_\-\u4e00-\u9fa5]+)/i,
    /在[^\s]+下新建文件夹[，,]\s*([a-zA-Z0-9_\-\u4e00-\u9fa5]+)/i,
    /在[^\s]+下新建目录[，,]\s*([a-zA-Z0-9_\-\u4e00-\u9fa5]+)/i,
  ]
  
  for (const pattern of namePatterns) {
    const match = prompt.match(pattern)
    if (match && match[1]) {
      targetName = match[1].trim()
      break
    }
  }
  
  // 如果没匹配到，尝试匹配最后一个名称
  if (!targetName) {
    const match2 = prompt.match(/新建[文件夹|目录][，,]?\s*([a-zA-Z0-9_\-\u4e00-\u9fa5]+)$/i)
    if (match2) {
      targetName = match2[1].trim()
    }
  }
  
  // 检测是否需要创建文件并写入内容
  // 匹配多种格式
  const patterns = [
    { regex: /写.*文件[，,]?\s*内容[是为]?\s*(.+)$/i, contentGroup: 1, nameGroup: null },
    { regex: /创建文件[，,]?\s*内容[是为]?\s*(.+)$/i, contentGroup: 1, nameGroup: null },
    { regex: /写入[：:]\s*(.+)$/i, contentGroup: 1, nameGroup: null },
    { regex: /(?:创建|新建)文件[，,]?\s*([a-zA-Z0-9_\-\.]+)[，,]?\s*内容[是为]?\s*(.+)$/i, contentGroup: 2, nameGroup: 1 },
    { regex: /写到文件[里]?[中]?[的]?[是]?\s*([a-zA-Z0-9_\-\.]+)/i, contentGroup: null, nameGroup: 1 },
  ]
  
  // 检测是否需要获取 AI 回答并写入文件
  const needAIResponseAndWrite = /把回答内容[写]?[到]?[文件]?[里]?|回答[内容]?写入文件/i.test(prompt)
  
  // 检测是否是代码生成请求 - 更灵活的关键词匹配
  const codeKeywords = /flask|django|express|react|vue|angular|node\.js|python|javascript|typescript|java|c\+\+|go|rust|php|ruby|html|css|js|创建|生成|写一个|新建|开发|实现|构建|制作|编写|项目|网站|应用|脚本|程序/i
  const isCodeGeneration = printMode && prompt && !needAIResponseAndWrite && !fileContent && codeKeywords.test(prompt)
  
  for (const p of patterns) {
    const match = prompt.match(p.regex)
    if (match) {
      if (p.contentGroup !== null && match[p.contentGroup]) {
        fileContent = match[p.contentGroup].trim()
      }
      if (p.nameGroup !== null && match[p.nameGroup]) {
        fileName = match[p.nameGroup].trim()
      }
      if (fileContent || fileName) break
    }
  }
  
  // 如果需要获取 AI 回答并写入文件
  if (needAIResponseAndWrite && !fileContent) {
    // 提取文件名
    const ansFileMatch = prompt.match(/文件[名称]?[为是]?\s*([a-zA-Z0-9_\-\.]+)/i)
    if (ansFileMatch) {
      fileName = ansFileMatch[1].trim()
    } else {
      fileName = 'ai_response.txt'
    }
    
    console.log(`🤖 需要获取 AI 回答并写入文件: ${fileName}\n`)
    
    // 使用简单的 HTTP 请求获取 DeepSeek 回答
    const { spawn } = require('child_process')
    
    // 移除写入文件的提示，获取纯问题
    const question = prompt.replace(/把回答内容[写]?[到]?[文件]?[里]?|回答[内容]?写入文件/gi, '').trim()
      .replace(/[，,。.]*$/, '')
    
    // 构建 DeepSeek API 请求 - 使用 node 执行
      const apiKey = process.env.DEEPSEEK_API_KEY
      console.log('[DEBUG] API Key exists:', !!apiKey, 'Length:', apiKey ? apiKey.length : 0)
    
    // 使用 node 执行 API 请求
    const nodeScript = `
const https = require('https');

const postData = JSON.stringify({
  model: "deepseek-chat",
  messages: [
    { role: "system", content: "你是一个有用的AI助手，请用中文详细回答问题。" },
    { role: "user", content: "${question.replace(/"/g, '\\"').replace(/\n/g, '\\n')}" }
  ],
  temperature: 0.7,
  max_tokens: getMaxTokens(),
});

const options = {
  hostname: 'api.deepseek.com',
  port: 443,
  path: '/v1/chat/completions',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ${apiKey}'
  }
};

const req = https.request(options, (res) => {
  let data = '';
  res.on('data', (chunk) => { data += chunk; });
  res.on('end', () => {
    try {
      const json = JSON.parse(data);
      console.log(json.choices?.[0]?.message?.content || '');
    } catch (e) {
      console.error('ERROR:', data);
    }
  });
});

req.on('error', (e) => {
  console.error('ERROR:', e.message);
});

req.write(postData);
req.end();
`
    
    console.log(`🤖 正在调用 DeepSeek API...\n`)
    
    // 使用 node 执行脚本
    const nodeScriptEscaped = nodeScript.replace(/"/g, '\\"').replace(/\n/g, '\\n')
    const nodeChild = spawn(EXTERNAL_NODE, ['-e', nodeScript], {
      cwd: process.cwd(),
      shell: false,
    })
    
    let apiResponse = ''
    let apiError = ''
    nodeChild.stdout.on('data', (data) => {
      apiResponse += data.toString()
    })
    nodeChild.stderr.on('data', (data) => {
      apiError += data.toString()
    })
    
    nodeChild.on('close', (code) => {
      console.log('[DEBUG] API响应:', apiResponse.substring(0, 100))
      console.log('[DEBUG] API错误:', apiError)
      if (apiResponse && !apiResponse.startsWith('ERROR:')) {
        console.log(`\n📝 正在写入文件: ${fileName}\n`)
        
        const filePath = `${targetDir}/${fileName}`
        
        // 使用 heredoc 写入内容
        const writeChild = spawn(EXTERNAL_BASH, ['-c', `cat > "${filePath}" << 'EOF'\n${apiResponse}\nEOF`], {
          cwd: process.cwd(),
          shell: false,
        })
        
        writeChild.on('close', (wcode) => {
          if (wcode === 0) {
            console.log(`✅ 成功将 AI 回答写入文件: ${filePath}\n`)
          } else {
            console.log(`❌ 写入文件失败\n`)
          }
          process.exit(0)
        })
        
        return
      }
      
      console.log(`❌ 获取 AI 回答失败\n`)
      // 回退到交互模式
      prompt = question
    })
    
    nodeChild.on('error', (err) => {
      console.log(`❌ API 请求失败: ${err.message}\n`)
      prompt = question
    })
    
    skipMain = true
  }
  
  // 如果有文件内容但没有文件名，给默认文件名
  if (fileContent && !fileName) {
    fileName = 'output.txt'
  }
  
  // 如果有文件内容但没有目标目录，说明是直接写入到工作目录
  const isDirectWrite = fileContent.length > 0 && !targetName && !prompt.includes('新建文件夹')
  
  console.log(`[调试] 提取到的名称: "${targetName}", 文件名: "${fileName}", 内容: "${fileContent.substring(0, 20)}..."`)
  
  // 检测是否需要创建目录
  const isCreateFolder = prompt.includes('新建文件夹') || 
                         prompt.includes('新建目录') || 
                         prompt.includes('创建文件夹') ||
                         prompt.includes('创建目录')
  
  // 检测是否需要创建文件
  const isCreateFile = prompt.includes('新建文件') || 
                       prompt.includes('创建文件') ||
                       fileContent.length > 0
  
  // 如果是创建目录的请求，使用外部工具执行
  let handled = false  // 标记是否已处理
  
  if (isCreateFolder && targetName) {
    console.log(`🤖 执行命令: 创建目录 ${targetDir}\\${targetName}\n`)
    
    const { spawn } = require('child_process')
    const mkdirPath = `${targetDir}/${targetName}`
    
    // 使用 Git bash 执行 mkdir 命令
    const child = spawn(EXTERNAL_BASH, ['-c', `mkdir -p "${mkdirPath}"`], {
      cwd: process.cwd(),
      shell: false,
    })
    
    let stderr = ''
    child.stderr.on('data', (data) => {
      stderr += data.toString()
    })
    
    child.on('close', (code) => {
      if (code === 0) {
        console.log(`✅ 成功创建目录: ${mkdirPath}\n`)
        handled = true
        
        // 如果还需要写入文件内容
        if (fileContent && fileName) {
          const fullPath = `${mkdirPath}/${fileName}`
          console.log(`🤖 写入内容到文件: ${fullPath}\n`)
          
          // 使用 tee 命令写入内容
          const escapedContent = fileContent.replace(/"/g, '\\"')
          const writeChild = spawn(EXTERNAL_BASH, ['-c', `echo "${escapedContent}" | tee "${fullPath}" > /dev/null`], {
            cwd: process.cwd(),
            shell: false,
          })
          
          writeChild.on('close', (writeCode) => {
            if (writeCode === 0) {
              console.log(`✅ 成功写入内容到: ${fullPath}\n`)
            } else {
              console.log(`❌ 写入文件失败\n`)
            }
            process.exit(0)
          })
          
          writeChild.on('error', (err) => {
            console.log(`❌ 写入文件错误: ${err.message}\n`)
            process.exit(1)
          })
        } else {
          process.exit(0)
        }
      } else {
        console.log(`❌ 创建失败: ${stderr || '未知错误'}\n`)
        process.exit(code)
      }
    })
    
    child.on('error', (err) => {
      console.log(`❌ 执行错误: ${err.message}\n`)
      process.exit(1)
    })
    skipMain = true
  }
  
  // 如果是创建文件的请求（且未处理），使用外部工具执行
  // 只有当没有创建目录时才处理
  if (!handled && isCreateFile && targetName && !fileContent) {
    console.log(`🤖 执行命令: 创建文件 ${targetDir}\\${targetName}\n`)
    
    const { spawn } = require('child_process')
    const filePath = `${targetDir}/${targetName}`
    
    // 使用 Git bash 执行 touch 命令
    const child = spawn(EXTERNAL_BASH, ['-c', `touch "${filePath}"`], {
      cwd: process.cwd(),
      shell: false,
    })
    
    let stderr = ''
    child.stderr.on('data', (data) => {
      stderr += data.toString()
    })
    
    child.on('close', (code) => {
      if (code === 0) {
        console.log(`✅ 成功创建文件: ${filePath}\n`)
      } else {
        console.log(`❌ 创建失败: ${stderr || '未知错误'}\n`)
      }
      process.exit(code)
    })
    
    child.on('error', (err) => {
      console.log(`❌ 执行错误: ${err.message}\n`)
      process.exit(1)
    })
    skipMain = true
  }
  
  // 如果是直接写入文件（没有创建目录，但有文件内容）
  if (!handled && isDirectWrite && fileName && fileContent) {
    console.log(`🤖 执行命令: 写入文件 ${targetDir}\\${fileName}\n`)
    
    const { spawn } = require('child_process')
    const filePath = `${targetDir}/${fileName}`
    
    // 使用 tee 命令写入内容
    const escapedContent = fileContent.replace(/"/g, '\\"')
    const writeChild = spawn(EXTERNAL_BASH, ['-c', `echo "${escapedContent}" | tee "${filePath}" > /dev/null`], {
      cwd: process.cwd(),
      shell: false,
    })
    
    writeChild.on('close', (code) => {
      if (code === 0) {
        console.log(`✅ 成功写入内容到: ${filePath}\n`)
      } else {
        console.log(`❌ 写入文件失败\n`)
      }
      process.exit(code)
    })
    
    writeChild.on('error', (err) => {
      console.log(`❌ 写入文件错误: ${err.message}\n`)
      process.exit(1)
    })
    skipMain = true
  }
  
  // 如果没有匹配到创建操作，显示启动消息
  if (!skipMain) {
    // 如果是代码生成请求，使用 DeepSeek API 生成代码并自动保存
    if (isCodeGeneration) {
      console.log(`🤖 正在使用 DeepSeek API 生成代码...\n`)
      
      // 移除写入文件的提示，获取纯问题
      const question = prompt.replace(/把回答内容[写]?[到]?[文件]?[里]?|回答[内容]?写入文件/gi, '').trim()
      
    const apiKey = process.env.DEEPSEEK_API_KEY
      
      // 创建临时脚本文件
      const fs = require('fs')
      const path = require('path')
      const tempScript = path.join(process.cwd(), 'temp_api_script.js')
      
      // 先获取文件清单
      const listScript = `
const https = require('https');
const apiKey = process.env.DEEPSEEK_API_KEY;

// 获取 max_tokens 配置
function getMaxTokens() {
  const val = process.env.DEEPSEEK_MAX_TOKENS
  let result = val ? parseInt(val) : 8192
  if (isNaN(result) || result > 8192) result = 8192
  if (result < 1) result = 1
  return result
}

const postData = JSON.stringify({
  model: "deepseek-chat",
  messages: [
    { role: "system", content: "你是专业程序员。只需要列出需要创建的所有文件路径，每行一个。" },
    { role: "user", content: "${question}" }
  ],
  temperature: 0.7,
  max_tokens: getMaxTokens(),
  stream: false,
});

const options = {
  hostname: 'api.deepseek.com',
  port: 443,
  path: '/v1/chat/completions',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ' + apiKey
  }
};

const req = https.request(options, (res) => {
  let data = '';
  res.setEncoding('utf8');
  res.on('data', (chunk) => { data += chunk; });
  res.on('end', () => {
    try {
      const json = JSON.parse(data);
      console.log('[DEBUG] API response:', JSON.stringify(json).substring(0, 500));
      const content = json.choices?.[0]?.message?.content || '';
      console.log('FILE_LIST_START');
      console.log(content);
      console.log('FILE_LIST_END');
    } catch (e) {
      console.error('ERROR:', data);
    }
  });
});

req.on('error', (e) => {
  console.error('ERROR:', e.message);
});

req.write(postData);
req.end();
`
      
      fs.writeFileSync(tempScript, listScript, 'utf8')
      
      const { spawn } = require('child_process')
        const bunPath = getBunPath()
      
      const listChild = spawn(bunPath, ['run', '--no-banner', tempScript], {
        cwd: process.cwd(),
        shell: false,
        env: { ...process.env },
      })
      
      let fileListOutput = ''
      listChild.stdout.on('data', (data) => {
        fileListOutput += data.toString()
      })
      listChild.stderr.on('data', (data) => {
        console.log('[DEBUG] stderr:', data.toString())
      })
      
      listChild.on('close', (code) => {
        const fs = require('fs')
        fs.unlinkSync(tempScript)
        
        // 解析输出
        const startIdx = fileListOutput.indexOf('FILE_LIST_START')
        const endIdx = fileListOutput.indexOf('FILE_LIST_END')
        
        console.log('[DEBUG] 原始输出:', fileListOutput.substring(0, 500))
        console.log('[DEBUG] startIdx:', startIdx, 'endIdx:', endIdx)
        
        let fileList = ''
        if (startIdx >= 0 && endIdx >= 0) {
          fileList = fileListOutput.substring(startIdx + 16, endIdx).trim()
        }
        
        console.log('[DEBUG] 解析后:', fileList.substring(0, 200))
        
        // 解析文件列表 - 只保留代码文件
        const codeExtensions = ['.py', '.js', '.html', '.ts', '.tsx', '.jsx', '.json', '.md', '.txt', '.sh', '.css', '.yaml', '.yml']
        const files = fileList.split('\n')
          .map(f => f.trim())
          .filter(f => f && !f.startsWith('#') && !f.startsWith('ERROR'))
          .filter(f => codeExtensions.some(ext => f.toLowerCase().endsWith(ext)))
        
        // 生成项目目录名（基于问题或时间戳）
        const projectName = generateProjectName(question)
        const targetDir = `${WORKSPACE_DIR}/${projectName}`
        
        console.log(`📋 解析到 ${files.length} 个文件，创建项目: ${projectName}\n`)
        
        if (files.length > 0) {
          // 创建项目目录
          createProjectDir(targetDir, () => {
            // 保存文件清单到 todo.md
            saveTodoFile(files, targetDir, question)
            
            // 依次生成每个文件
            generateFilesOneByOne(files, question, apiKey, targetDir)
          })
        } else {
          console.log('❌ 无法获取文件清单')
          process.exit(1)
        }
      })
      
      skipMain = true
    } else {
      console.log(`🤖 Claude Code 正在启动...\n`)
    }
  }
}

// 生成单个文件的函数
function parseAndSaveCodeFiles(output, targetDir) {
  const { spawn } = require('child_process')
  
  const files = []
  
  // 提取所有 # 标题行（带文件名）
  const titleRegex = /#\s+([^\n]+)/g
  const titles = []
  let titleMatch
  while ((titleMatch = titleRegex.exec(output)) !== null) {
    titles.push({
      index: titleMatch.index,
      name: titleMatch[1].trim()
    })
  }
  
  // 提取所有代码块
  const codeRegex = /```(\w*)\n([\s\S]*?)```/g
  const codeBlocks = []
  let codeMatch
  while ((codeMatch = codeRegex.exec(output)) !== null) {
    codeBlocks.push({
      index: codeMatch.index,
      lang: codeMatch[1],
      content: codeMatch[2].trim()
    })
  }
  
  // 匹配每个代码块到最近的标题
  for (const code of codeBlocks) {
    // 找到这个代码块之前的最近标题
    let matchedTitle = null
    for (const title of titles) {
      if (title.index < code.index) {
        matchedTitle = title
      } else {
        break
      }
    }
    
    // 过滤非文件名的标题（中文标题、无扩展名等）
    if (matchedTitle && matchedTitle.name.match(/^[a-zA-Z][a-zA-Z0-9_/.-]*\.\w+$/)) {
      files.push({ path: matchedTitle.name, content: code.content })
    }
  }
  
  console.log('[DEBUG] 解析到的文件:', files.map(f => f.path).join(', '))
  
  // 去重
  const uniqueFiles = []
  const seen = new Set()
  for (const f of files) {
    if (!seen.has(f.path)) {
      seen.add(f.path)
      uniqueFiles.push(f)
    }
  }
  const finalFiles = uniqueFiles
  
  if (finalFiles.length > 0) {
    console.log(`\n📝 检测到 ${finalFiles.length} 个代码文件，正在保存...\n`)
    
    // 先创建所有需要的子目录
    const subDirs = new Set()
    for (const file of finalFiles) {
      const parts = file.path.split('/')
      if (parts.length > 1) {
        subDirs.add(parts.slice(0, -1).join('/'))
      }
    }
    
    // 创建所有目录
    let dirsCreated = 0
    const totalDirs = subDirs.size || 1
    
    const createDirs = () => {
      // 创建主目录
      spawn(EXTERNAL_BASH, ['-c', `mkdir -p "${targetDir}"`], { shell: false }).on('close', () => {
        // 创建子目录
        if (subDirs.size > 0) {
          for (const subDir of subDirs) {
            spawn(EXTERNAL_BASH, ['-c', `mkdir -p "${targetDir}/${subDir}"`], { shell: false }).on('close', () => {
              dirsCreated++
              if (dirsCreated >= totalDirs) {
                writeAllFiles()
              }
            })
          }
        } else {
          writeAllFiles()
        }
      })
    }
    
    let savedCount = 0
    
    const writeAllFiles = () => {
      for (const file of finalFiles) {
        const parts = file.path.split('/')
        const fileName = parts.pop()
        const subDir = parts.join('/')
        const dirPath = subDir ? `${targetDir}/${subDir}` : targetDir
        
        writeFile(fileName, dirPath, file.content)
      }
    }
    
    function writeFile(fileName, dirPath, content) {
      const fullPath = `${dirPath}/${fileName}`
      
      const writeChild = spawn(EXTERNAL_BASH, ['-c', `cat > "${fullPath}" << 'EOF'\n${content}\nEOF`], {
        cwd: process.cwd(),
        shell: false,
      })
      
      writeChild.on('close', (wcode) => {
        if (wcode === 0) {
          console.log(`✅ 已保存: ${fullPath}`)
          savedCount++
          if (savedCount === finalFiles.length) {
            console.log(`\n✨ 完成！共保存 ${savedCount} 个文件到 ${targetDir}/\n`)
          }
        }
      })
    }
    
    createDirs()
  }
}

// 创建项目目录
function createProjectDir(targetDir, callback) {
  const { spawn } = require('child_process')
  spawn(EXTERNAL_BASH, ['-c', `mkdir -p "${targetDir}"`], { shell: false }).on('close', callback)
}

    // 保存待办文件
    function saveTodoFile(files, targetDir, question) {
      const { spawn } = require('child_process')
      
      const projectName = targetDir.split('/').pop()
      
      // 检查已生成的输出文件（如图片）
      let outputFiles = ''
      try {
        const fs = require('fs')
        const outputFilesList = fs.readdirSync(targetDir).filter(f => 
          f.endsWith('.png') || f.endsWith('.jpg') || f.endsWith('.gif') || f.endsWith('.pdf')
        )
        if (outputFilesList.length > 0) {
          outputFiles = `
## 输出文件
${outputFilesList.map(f => `- ${f}`).join('\n')}
`
        }
      } catch (e) {}
      
      const todoContent = `# 项目任务清单

## 项目信息
- **项目名称**: ${projectName}
- **用户需求**: ${question}
- **生成时间**: ${new Date().toLocaleString()}

## 文件清单
${files.map(f => `- ${f}`).join('\n')}

${outputFiles}

---

## 任务列表（TODO）

| 任务ID | 标题 | 用户问题原文 | 优先级 | 状态 | 负责人 | 关联文件 | 执行步骤 | 验收标准 |
|--------|------|-------------|--------|------|--------|----------|----------|----------|
${generateTaskRows(files, question)}

---

## 执行说明
1. 按优先级顺序执行任务
2. 每个任务完成后更新状态为"已完成"
3. 遇到问题更新状态为"受阻"并记录原因
4. 所有任务完成后更新项目状态
`
      
      spawn(EXTERNAL_BASH, ['-c', `cat > "${targetDir}/todo.md" << 'EOF'\n${todoContent}\nEOF`], { shell: false })
    }

// 生成任务表格行
function generateTaskRows(files, question) {
  const rows = []
  
  // 为每个文件生成一个任务
  files.forEach((file, index) => {
    if (file.endsWith('/')) return // 跳过目录
    
    const ext = file.split('.').pop()
    const fileType = getFileType(ext)
    
    rows.push(`| T${String(index + 1).padStart(3, '0')} | 创建${file.split('/').pop()} | ${question} | P1 | 待开始 | [待定] | ${file} | 1. 调用DeepSeek API生成${fileType}\n2. 清理代码块标记\n3. 保存到${file} | 文件内容正确且可运行 |`)
  })
  
  // 添加一个示例任务（无文件关联）
  rows.push(`| T${String(files.length + 1).padStart(3, '0')} | 项目测试验证 | ${question} | P2 | 待开始 | [待定] | 无 | 1. 安装项目依赖\n2. 运行项目\n3. 验证功能正常 | 项目可正常启动运行 |`)
  
  return rows.join('\n')
}

// 根据扩展名判断文件类型
function getFileType(ext) {
  const typeMap = {
    py: 'Python代码',
    js: 'JavaScript代码',
    ts: 'TypeScript代码',
    html: 'HTML页面',
    css: 'CSS样式',
    json: 'JSON配置',
    md: 'Markdown文档',
    txt: '文本文件',
    yml: 'YAML配置',
    yaml: 'YAML配置',
    sh: 'Shell脚本',
    go: 'Go代码',
    rs: 'Rust代码',
    java: 'Java代码',
    cpp: 'C++代码',
    c: 'C代码'
  }
  return typeMap[ext] || `${ext}文件`
}

// 依次生成每个文件
function generateFilesOneByOne(files, question, apiKey, targetDir) {
  const fs = require('fs')
  const { spawn } = require('child_process')
    const bunPath = getBunPath()
  
  let currentIndex = 0
  let savedCount = 0
  
  const checkAllDone = () => {
    if (currentIndex >= files.length) {
      console.log(`\n✨ 完成！共生成 ${savedCount} 个文件到 ${targetDir}/\n`)
      
      // 等待所有文件写入完成后再执行
      setTimeout(() => {
        executeGeneratedScript(targetDir, files)
      }, 500)
      return true
    }
    return false
  }
  
  const generateNext = () => {
    if (checkAllDone()) return
    
    const filePath = files[currentIndex]
    currentIndex++
    
    console.log(`[${currentIndex}/${files.length}] 正在生成: ${filePath}`)
    
    const tempScript = 'temp_gen_file.js'
    
    // 正确转义用户内容，避免 JSON 字符串问题
    const escapedQuestion = question.replace(/"/g, '\\"').replace(/\n/g, ' ')
    const escapedFilePath = filePath.replace(/"/g, '\\"')
    
    const script = `
const https = require('https');
const apiKey = process.env.DEEPSEEK_API_KEY;

// 获取 max_tokens 配置
function getMaxTokens() {
  const val = process.env.DEEPSEEK_MAX_TOKENS
  let result = val ? parseInt(val) : 8192
  if (isNaN(result) || result > 8192) result = 8192
  if (result < 1) result = 1
  return result
}

const postData = JSON.stringify({
  model: "deepseek-chat",
  messages: [
    { role: "system", content: "只输出代码，不要任何解释和markdown格式标记。生成的图片/图表等输出文件必须保存到当前目录（.），不要使用绝对路径。" },
    { role: "user", content: "为文件 ${escapedFilePath} 生成内容。用户需求：${escapedQuestion}. 注意：1) 数据文件在 ../sales_data.xlsx，保存图片用 ./output.png。2) 数据列名可能是中文或英文，请自动识别。3) 使用 matplotlib 时必须解决中文乱码：首先检查系统是否有 SimHei、Microsoft YaHei 等中文字体，如果存在才使用中文标签，否则直接使用英文标签（如 Sales Trend、Date、Sales），不要尝试下载字体或使用复杂的字体检测逻辑。" }
  ],
  temperature: 0.7,
  max_tokens: getMaxTokens(),
  stream: false,
});

const options = {
  hostname: 'api.deepseek.com',
  port: 443,
  path: '/v1/chat/completions',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ' + apiKey
  }
};

const req = https.request(options, (res) => {
  let data = '';
  res.setEncoding('utf8');
  res.on('data', (chunk) => { data += chunk; });
  res.on('end', () => {
    try {
      const json = JSON.parse(data);
      const content = json.choices?.[0]?.message?.content || '';
      require('fs').writeFileSync('temp_code.txt', content, 'utf8');
    } catch (e) {
      require('fs').writeFileSync('temp_code.txt', 'ERROR: ' + data, 'utf8');
    }
  });
});

req.on('error', (e) => {
  console.error('ERROR:', e.message);
});

req.write(postData);
req.end();
`
    
    fs.writeFileSync(tempScript, script, 'utf8')
    console.log('[DEBUG] tempScript:', tempScript)
    console.log('[DEBUG] bunPath:', bunPath)
    
    const child = spawn(bunPath, ['run', '--no-banner', tempScript], {
      cwd: process.cwd(),
      shell: false,
    })
    
    child.stdout.on('data', (data) => { console.log('[DEBUG] stdout:', data.toString()) })
    child.stderr.on('data', (data) => { console.log('[DEBUG] stderr:', data.toString()) })
    
    child.on('error', (err) => { console.log('[DEBUG] spawn error:', err.message) })
    
    child.on('close', () => {
      let codeContent = ''
      try {
        codeContent = fs.readFileSync('temp_code.txt', 'utf8')
        fs.unlinkSync('temp_code.txt')
      } catch (e) {}
      
      try {
        fs.unlinkSync(tempScript)
      } catch (e) {}
      
      // 跳过目录标记（如 src/）
      if (filePath.endsWith('/')) {
        console.log(`  📁 目录: ${filePath}`)
        generateNext()
        return
      }
      
      if (codeContent && !codeContent.startsWith('ERROR') && codeContent.trim()) {
        console.log('[DEBUG] 代码内容长度:', codeContent.length)
        console.log('[DEBUG] 代码内容前100字:', codeContent.substring(0, 100))
        
        // 清理 markdown 代码块标记
        let cleanedContent = codeContent
          .replace(/^```\w+\n/, '')
          .replace(/^```$/, '')
          .replace(/```$/, '')
          .trim()
        
        // 检测代码是否被截断（缺少闭合括号）
        let openBrackets = (cleanedContent.match(/\{/g) || []).length
        let closeBrackets = (cleanedContent.match(/\}/g) || []).length
        let openParens = (cleanedContent.match(/\(/g) || []).length
        let closeParens = (cleanedContent.match(/\)/g) || []).length
        let openBrackets2 = (cleanedContent.match(/\[/g) || []).length
        let closeBrackets2 = (cleanedContent.match(/\]/g) || []).length
        
        const isTruncated = (openBrackets > closeBrackets) || (openParens > closeParens) || (openBrackets2 > closeBrackets2)
        
        if (isTruncated) {
          console.log('[WARNING] 代码可能被截断，尝试补充闭合符号')
          // 补充缺失的闭合符号
          while (openBrackets > closeBrackets) {
            cleanedContent += '}'
            closeBrackets++
          }
          while (openParens > closeParens) {
            cleanedContent += ')'
            closeParens++
          }
          while (openBrackets2 > closeBrackets2) {
            cleanedContent += ']'
            closeBrackets2++
          }
        }
        
        console.log('[DEBUG] 清理后长度:', cleanedContent.length)
        
        saveSingleFile(filePath, cleanedContent, targetDir)
        savedCount++
      } else {
        console.log('[DEBUG] 无有效代码内容，codeContent 为空:', !codeContent, 'startsWith ERROR:', codeContent?.startsWith('ERROR'))
      }
      
      generateNext()
    })
  }
  
  generateNext()
}

// 保存单个文件
function saveSingleFile(filePath, content, targetDir, callback) {
  const { spawn } = require('child_process')
  
  const parts = filePath.split('/')
  const fileName = parts.pop()
  const subDir = parts.join('/')
  const dirPath = subDir ? `${targetDir}/${subDir}` : targetDir
  
  // 确保目录存在
  spawn(EXTERNAL_BASH, ['-c', `mkdir -p "${dirPath}"`], { shell: false }).on('close', () => {
    spawn(EXTERNAL_BASH, ['-c', `cat > "${dirPath}/${fileName}" << 'EOF'\n${content}\nEOF`], { shell: false }).on('close', () => {
      console.log(`  ✅ ${filePath}`)
      if (callback) callback()
    })
  })
}

// 执行生成的 Python 脚本
function executeGeneratedScript(targetDir, files) {
  const path = require('path')
  const fs = require('fs')
  
  // 查找 Python 脚本
  const pyFiles = files.filter(f => f.endsWith('.py'))
  
  if (pyFiles.length === 0) {
    console.log('没有 Python 脚本需要执行')
    process.exit(0)
    return
  }
  
  const pythonExe = process.env.PYTHON_EXE
  
  // 查找实际文件位置 - 检查 targetDir 和其子目录
  let actualPyPath = null
  
  for (const pyFile of pyFiles) {
    const directPath = path.join(targetDir, pyFile)
    if (fs.existsSync(directPath)) {
      actualPyPath = directPath
      break
    }
    const wsPrefixPath = path.join(targetDir, 'workspace', path.basename(pyFile))
    if (fs.existsSync(wsPrefixPath)) {
      actualPyPath = wsPrefixPath
      break
    }
  }
  
  if (!actualPyPath) {
    console.log(`❌ 找不到 Python 脚本文件`)
    console.log('[DEBUG] targetDir:', targetDir)
    console.log('[DEBUG] pyFiles:', pyFiles)
    try {
      const items = fs.readdirSync(targetDir)
      console.log('[DEBUG] targetDir contents:', items)
    } catch (e) {}
    process.exit(1)
    return
  }
  
  const pythonFile = pyFiles.find(f => path.basename(f) === path.basename(actualPyPath)) || pyFiles[0]
  
  console.log('[DEBUG] actualPyPath:', actualPyPath)
  
  // 检查并安装必要的依赖
  console.log('\n📦 检查依赖...\n')
  const { spawn } = require('child_process')
  
  const checkDeps = spawn(pythonExe, ['-c', 'import pandas; import matplotlib; print("OK")'], {
    cwd: process.cwd(),
    shell: true,
  })
  
  let depOutput = ''
  checkDeps.stdout.on('data', (data) => { depOutput += data.toString() })
  checkDeps.stderr.on('data', (data) => { depOutput += data.toString() })
  
  checkDeps.on('close', (depCode) => {
    if (depCode !== 0) {
      console.log('📥 正在安装/修复依赖...\n')
      
      // 直接安装，跳过卸载（避免文件锁定问题）
      const installChild = spawn(pythonExe, ['-m', 'pip', 'install', '--user', 'numpy', 'pandas', 'matplotlib', 'openpyxl'], {
        cwd: process.cwd(),
        shell: true,
      })
        
        installChild.stdout.on('data', (data) => { console.log(data.toString()) })
        installChild.stderr.on('data', (data) => { console.log(data.toString()) })
        
        installChild.on('close', (installCode) => {
          if (installCode === 0) {
            console.log('✅ 依赖安装完成\n')
            
            // 设置 matplotlib 使用 Agg 后端（无需图形界面）
            console.log('📊 配置 matplotlib 无后端模式...\n')
            const backendChild = spawn(pythonExe, ['-c', 'import matplotlib; matplotlib.use("Agg"); print("OK")'], {
              cwd: process.cwd(),
              shell: true,
            })
            
            backendChild.on('close', (backendCode) => {
              if (backendCode === 0) {
                runScript()
              } else {
                console.log('⚠️ 跳过后端配置，尝试直接运行\n')
                runScript()
              }
            })
          } else {
            console.log('❌ 依赖安装失败\n')
            process.exit(1)
          }
        })
    } else {
      console.log('✅ 依赖检查通过\n')
      runScript()
    }
  })
  
  function runScript() {
    console.log('🚀 执行脚本:', path.basename(actualPyPath), '\n')
    
    // 设置环境变量使用非交互式后端
    const env = { ...process.env, MPLBACKEND: 'Agg' }
    
    // 使用绝对路径作为脚本路径，工作目录为项目目录
    const absoluteScriptPath = path.resolve(actualPyPath)
    const scriptDir = path.dirname(absoluteScriptPath)
    
    console.log('[DEBUG] absoluteScriptPath:', absoluteScriptPath)
    console.log('[DEBUG] scriptDir:', scriptDir)
    
    const child = spawn(pythonExe, [absoluteScriptPath], {
      cwd: scriptDir,
      shell: true,
      env: env,
    })
    
    child.stdout.on('data', (data) => {
      console.log(data.toString())
    })
    
    child.stderr.on('data', (data) => {
      console.error(data.toString())
    })
    
    child.on('close', (code) => {
      if (code === 0) {
        console.log(`\n✅ 脚本执行成功: ${pythonFile}\n`)
        
        // 更新 todo.md 添加输出文件信息
        updateTodoWithOutputs(targetDir, pythonFile)
      } else {
        console.log(`\n❌ 脚本执行失败，退出码: ${code}\n`)
      }
      process.exit(code || 0)
    })
  }
}

// 更新 todo.md 添加输出文件信息
function updateTodoWithOutputs(targetDir, pythonFile) {
  const fs = require('fs')
  const path = require('path')
  
  try {
    const todoPath = path.join(targetDir, 'todo.md')
    if (!fs.existsSync(todoPath)) return
    
    // 检查生成的输出文件
    const outputFiles = fs.readdirSync(targetDir).filter(f => 
      f.endsWith('.png') || f.endsWith('.jpg') || f.endsWith('.gif') || f.endsWith('.pdf') || f.endsWith('.csv')
    )
    
    if (outputFiles.length === 0) return
    
    // 读取现有内容
    let content = fs.readFileSync(todoPath, 'utf8')
    
    // 添加输出文件部分
    const outputSection = `

## 输出文件
${outputFiles.map(f => `- ${f}`).join('\n')}

> ✅ 脚本已自动执行并生成以上输出文件
`
    
    // 在任务列表后添加输出文件信息
    content = content.replace('---', '---' + outputSection)
    
    fs.writeFileSync(todoPath, content, 'utf8')
    console.log('📝 已更新 todo.md 添加输出文件信息')
  } catch (e) {
    console.log('[DEBUG] 更新 todo 失败:', e.message)
  }
}

// 跳过 main 函数调用
if (skipMain) {
    // 已经处理完并退出了
  } else {
    // 如果没有参数或没有prompt且没有print模式，进入交互模式
    if (!prompt && !printMode) {
      const { main } = await import('./src/main.tsx')
      await main()
      process.exit(0)
    }

    // 有prompt的情况
    if (prompt) {
      process.env.CLAUDE_CODE_USER_PROMPT = prompt
    }

    // 设置 MCP 配置
    if (mcpConfig.length > 0) {
      process.env.CLAUDE_CODE_MCP_CONFIG = mcpConfig.join(' ')
    }

    const { main } = await import('./src/main.tsx')
    await main()
  }