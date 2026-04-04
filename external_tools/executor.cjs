/**
 * External Tool Executor for Claude Code with DeepSeek
 * 支持文件操作和 Web 搜索
 */

const { spawn } = require('child_process');
const https = require('https');
const http = require('http');

const BASH_PATH = process.env.CLAUDE_CODE_GIT_BASH_PATH || 'D:/software/Git/bin/bash.exe';

function execBash(command, timeout = 10000) {
  return new Promise((resolve) => {
    const child = spawn(BASH_PATH, ['-c', command], {
      stdio: ['pipe', 'pipe', 'pipe'],
      env: process.env,
    });

    let stdout = '';
    let stderr = '';

    const timer = setTimeout(() => {
      child.kill();
      resolve({ success: false, stdout: '', stderr: 'Timeout' });
    }, timeout);

    child.stdout.on('data', (data) => stdout += data.toString());
    child.stderr.on('data', (data) => stderr += data.toString());

    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ success: code === 0, stdout: stdout.trim(), stderr: stderr.trim() });
    });
    child.on('error', (err) => {
      clearTimeout(timer);
      resolve({ success: false, stdout: '', stderr: err.message });
    });
  });
}

function httpGet(url, timeout = 8000) {
  return new Promise((resolve, reject) => {
    const proto = url.startsWith('https') ? https : http;
    const req = proto.get(url, { timeout }, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => resolve(data));
    });
    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Timeout'));
    });
  });
}

class ExternalToolExecutor {
  constructor() {
    this.cwd = process.cwd();
  }

  setCwd(cwd) {
    this.cwd = cwd;
  }

  async detectAndExecute(userInput) {
    const results = [];
    const input = userInput.toLowerCase();

    // 检测是否需要列出文件
    if (input.includes('列出') || input.includes('目录') || input.includes('文件') || 
        input.includes('list') || input.includes('files') || input.includes('ls')) {
      try {
        const result = await execBash(`cd "${this.cwd}" && ls -la`);
        results.push({ type: 'list_dir', content: result.stdout || result.stderr });
      } catch (e) {}
    }

    // 检测是否需要读取特定文件
    const readPatterns = [
      /读取[：:]\s*([^\s]+)/i,
      /read[：:]\s*([^\s]+)/i,
      /查看[：:]\s*([^\s]+)/i,
      /cat\s+([^\s]+)/i,
      /查看\s+(package\.json|README|tsconfig)/i,
      /查看\s+(.+?)\s*的?内容/i,
      /的内容/i,
    ];
    
    for (const pattern of readPatterns) {
      const match = userInput.match(pattern);
      if (match && match[1]) {
        const filePath = match[1].replace(/"/g, '').trim();
        if (filePath && !results.some(r => r.path === filePath)) {
          try {
            const result = await execBash(`cd "${this.cwd}" && cat "${filePath}"`);
            if (result.success && result.stdout) {
              results.push({ type: 'read_file', path: filePath, content: result.stdout.substring(0, 5000) });
            }
          } catch (e) {}
        }
      }
    }

    // 检测是否需要 package.json 内容
    if (input.includes('package.json') || input.includes('依赖') || input.includes('dependencies')) {
      if (!results.some(r => r.type === 'read_file' && r.path === 'package.json')) {
        try {
          const result = await execBash(`cd "${this.cwd}" && test -f package.json && cat package.json || echo "No package.json"`);
          if (result.success && result.stdout !== 'No package.json') {
            results.push({ type: 'read_file', path: 'package.json', content: result.stdout.substring(0, 3000) });
          }
        } catch (e) {}
      }
    }

    // 检测是否需要检查 Git 状态
    if (input.includes('git') || input.includes('状态') || input.includes('status')) {
      try {
        const result = await execBash(`cd "${this.cwd}" && git status --short 2>/dev/null || echo "Not a git repo"`);
        results.push({ type: 'git_status', content: result.stdout || result.stderr });
      } catch (e) {}
    }

    // 检测是否需要项目结构
    if (input.includes('结构') || input.includes('structure') || input.includes('目录树')) {
      try {
        const result = await execBash(`cd "${this.cwd}" && find . -maxdepth 3 -type f -name "*.ts" -o -name "*.js" -o -name "*.json" 2>/dev/null | head -30`);
        results.push({ type: 'project_structure', content: result.stdout || result.stderr });
      } catch (e) {}
    }

    // 检测是否需要搜索代码
    if (input.includes('搜索') || input.includes('search') || input.includes('grep')) {
      const searchPatterns = [
        /搜索[：:]\s*(.+?)(?:\s+在|\s+in|\s+文件)?/i,
        /search[：:]\s*(.+?)(?:\s+in|\s+在)?/i,
        /grep\s+(.+?)(?:\s+|\s*$)/i,
      ];
      
      for (const pattern of searchPatterns) {
        const match = userInput.match(pattern);
        if (match && match[1]) {
          const query = match[1].trim();
          try {
            const result = await execBash(`cd "${this.cwd}" && grep -r -l "${query}" . --include="*.ts" --include="*.js" 2>/dev/null`);
            results.push({ type: 'search', query, content: result.stdout || result.stderr });
          } catch (e) {}
        }
      }
    }

    // 检测本地代码搜索
    const localSearchTriggers = ['搜索代码', 'search code', '找函数', 'find function'];
    const needsLocalSearch = localSearchTriggers.some(t => input.includes(t));
    
    if (needsLocalSearch) {
      const keywordMatch = userInput.match(/搜索[代码]?[：:]\s*(.+)/i) || 
                          userInput.match(/search[ code]?[：:]\s*(.+)/i) ||
                          userInput.match(/找[函数]?[：:]\s*(.+)/i);
      if (keywordMatch) {
        const keyword = keywordMatch[1].trim();
        try {
          const { LocalSearchTool } = require('./local_search.cjs');
          const searchTool = new LocalSearchTool(this.cwd);
          const searchResults = await searchTool.searchCode(keyword);
          if (searchResults.length > 0) {
            let content = `搜索关键词: ${keyword}\n\n`;
            for (const r of searchResults) {
              if (r.type === 'filename') {
                content += `文件: ${r.file}\n`;
              } else if (r.type === 'content') {
                content += `文件: ${r.file}\n${r.lines}\n`;
              }
            }
            results.push({ type: 'local_search', query: keyword, content });
          }
        } catch (e) {
          console.error('[Executor] Local search error:', e.message);
        }
      }
    }

    // 检测是否需要 Web 搜索
    const webSearchTriggers = [
      '搜索', 'search', '查询',
      '什么是', 'what is', 'how to', '如何',
      '最新', 'latest', 'news',
      '趋势', 'trend', 'analysis',
      '市场', 'market', 'report',
      '介绍', 'explain',
      '?', '？',
    ];
    
    const needsWebSearch = webSearchTriggers.some(t => input.includes(t)) && 
      !input.includes('列出') && !input.includes('目录') && !input.includes('文件');
    
    if (needsWebSearch) {
      console.error('[Executor] Web search triggered');
      try {
        const searchResult = await this.webSearch(userInput);
        if (searchResult) {
          results.push(searchResult);
        }
      } catch (e) {
        console.error('[Executor] Web search error:', e.message);
      }
    }

    return results;
  }

  async webSearch(query) {
    try {
      // 使用 DuckDuckGo API
      const encodedQuery = encodeURIComponent(query);
      const url = `https://api.duckduckgo.com/?q=${encodedQuery}&format=json&no_html=1&skip_disambig=1`;
      
      const data = await httpGet(url, 8000);
      const json = JSON.parse(data);
      
      if (json.AbstractText) {
        return {
          type: 'web_search',
          query,
          content: json.AbstractText,
          source: json.AbstractSource || 'DuckDuckGo',
          url: json.AbstractURL || '',
        };
      }
      
      // 获取相关主题
      if (json.RelatedTopics && json.RelatedTopics.length > 0) {
        const results = json.RelatedTopics.slice(0, 5).map(topic => topic.Text).join('\n\n');
        return {
          type: 'web_search',
          query,
          content: `搜索结果：\n${results}`,
          source: 'DuckDuckGo',
        };
      }
      
      return null;
    } catch (e) {
      console.error('[Executor] DuckDuckGo failed:', e.message);
      
      // 备用：尝试 Bing HTML 搜索
      try {
        return await this.bingSearch(query);
      } catch (e2) {
        console.error('[Executor] Bing also failed:', e2.message);
        return null;
      }
    }
  }

  async bingSearch(query) {
    const encodedQuery = encodeURIComponent(query);
    const url = `https://www.bing.com/search?q=${encodedQuery}`;
    
    const data = await httpGet(url, 8000);
    
    // 简单解析 Bing 搜索结果
    const results = [];
    
    // 匹配结果标题和链接
    const titleMatch = data.match(/<h2[^>]*>([^<]+)<\/h2>/g);
    const linkMatch = data.match(/href="([^"]+)"[^>]*>/g);
    
    if (titleMatch && titleMatch.length > 0) {
      for (let i = 0; i < Math.min(5, titleMatch.length); i++) {
        const title = titleMatch[i].replace(/<[^>]+>/g, '').trim();
        results.push(`- ${title}`);
      }
    }
    
    if (results.length > 0) {
      return {
        type: 'web_search',
        query,
        content: `搜索结果：\n${results.join('\n')}`,
        source: 'Bing',
      };
    }
    
    return null;
  }

  formatResultsForPrompt(results) {
    let output = '【上下文信息】\n\n';
    
    for (const r of results) {
      if (r.type === 'list_dir') {
        output += '【目录列表】\n' + r.content + '\n\n';
      } else if (r.type === 'read_file') {
        output += `【文件: ${r.path}】\n\`\`\`\n${r.content}\n\`\`\`\n\n`;
      } else if (r.type === 'git_status') {
        output += '【Git 状态】\n' + r.content + '\n\n';
      } else if (r.type === 'project_structure') {
        output += '【项目结构】\n' + r.content + '\n\n';
      } else if (r.type === 'search') {
        output += `【代码搜索: ${r.query}】\n${r.content}\n\n`;
      } else if (r.type === 'web_search') {
        output += `【网络搜索结果: ${r.query}】\n来源: ${r.source}\n${r.content}\n`;
        if (r.url) output += `\n参考链接: ${r.url}`;
        output += '\n\n';
      }
    }
    
    return output;
  }
}

module.exports = { ExternalToolExecutor };

// 如果直接运行则执行搜索
if (require.main === module) {
  const query = process.argv.slice(2).join(' ');
  if (query) {
    const executor = new ExternalToolExecutor();
    executor.webSearch(query).then(r => {
      console.log(JSON.stringify(r, null, 2));
    }).catch(e => {
      console.error('Error:', e.message);
    });
  } else {
    console.log('Usage: node executor.cjs "search query"');
  }
}
