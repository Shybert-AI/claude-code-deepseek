/**
 * Local Code Search Tool
 * 在本地项目目录中搜索代码，不需要外网
 */

const { spawn } = require('child_process');

const BASH_PATH = process.env.CLAUDE_CODE_GIT_BASH_PATH || 'D:/software/Git/bin/bash.exe';

function execBash(command, timeout = 15000) {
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

class LocalSearchTool {
  constructor(cwd) {
    this.cwd = cwd || process.cwd();
  }

  async searchCode(query, options = {}) {
    const { extensions = ['.ts', '.tsx', '.js', '.jsx', '.json', '.md'], maxResults = 20 } = options;
    const results = [];
    
    // 构建搜索文件类型
    const extArgs = extensions.map(ext => `-name "*.${ext.replace('.', '')}"`).join(' -o ');
    
    // 搜索文件名
    try {
      const nameResult = await execBash(`cd "${this.cwd}" && find . -type f \\( ${extArgs} \\) -iname "*${query}*" 2>/dev/null | head ${maxResults}`);
      if (nameResult.success && nameResult.stdout) {
        nameResult.stdout.split('\n').forEach(file => {
          if (file) results.push({ type: 'filename', file, match: file });
        });
      }
    } catch (e) {}

    // 搜索文件内容
    try {
      const contentResult = await execBash(`cd "${this.cwd}" && grep -r -l -i "${query}" . \\( ${extArgs} \\) 2>/dev/null | head ${maxResults}`);
      if (contentResult.success && contentResult.stdout) {
        const files = contentResult.stdout.split('\n').filter(f => f);
        for (const file of files.slice(0, 10)) {
          try {
            const lineResult = await execBash(`cd "${this.cwd}" && grep -n -i "${query}" "${file}" 2>/dev/null | head 5`);
            if (lineResult.success && lineResult.stdout) {
              results.push({ 
                type: 'content', 
                file, 
                lines: lineResult.stdout.split('\n').slice(0, 5).join('\n')
              });
            }
          } catch (e) {}
        }
      }
    } catch (e) {}

    return results;
  }

  async searchByKeyword(keywords) {
    const results = [];
    const keywordsList = keywords.split(/[,，\s]+/).filter(k => k);
    
    for (const kw of keywordsList) {
      const searchResults = await this.searchCode(kw);
      results.push(...searchResults);
    }
    
    return results;
  }

  async getFileTree(maxDepth = 3) {
    try {
      const result = await execBash(`cd "${this.cwd}" && find . -maxdepth ${maxDepth} -type f \\( -name "*.ts" -o -name "*.tsx" -o -name "*.js" -o -name "*.json" -o -name "*.md" \\) 2>/dev/null | head 100`);
      if (result.success) {
        return result.stdout.split('\n').filter(f => f);
      }
    } catch (e) {}
    return [];
  }

  async searchFunction(functionName) {
    const results = [];
    
    // 搜索函数定义
    try {
      const defResult = await execBash(`cd "${this.cwd}" && grep -r -n "function ${functionName}" . --include="*.ts" --include="*.js" 2>/dev/null | head 10`);
      if (defResult.success && defResult.stdout) {
        results.push({ type: 'definition', content: defResult.stdout });
      }
    } catch (e) {}

    // 搜索函数调用
    try {
      const callResult = await execBash(`cd "${this.cwd}" && grep -r -n "${functionName}(" . --include="*.ts" --include="*.js" 2>/dev/null | head 10`);
      if (callResult.success && callResult.stdout) {
        results.push({ type: 'calls', content: callResult.stdout });
      }
    } catch (e) {}

    return results;
  }

  async readFileContent(filePath, startLine = 1, lines = 50) {
    try {
      const result = await execBash(`cd "${this.cwd}" && sed -n '${startLine},${startLine + lines}p' "${filePath}"`);
      if (result.success) {
        return { success: true, content: result.stdout };
      }
    } catch (e) {}
    return { success: false, error: e.message };
  }
}

// 测试
if (require.main === module) {
  const tool = new LocalSearchTool(process.cwd());
  
  const query = process.argv.slice(2).join(' ');
  if (query) {
    console.error('Searching for:', query);
    tool.searchCode(query).then(results => {
      console.log('Results:', JSON.stringify(results, null, 2));
    }).catch(e => {
      console.error('Error:', e.message);
    });
  } else {
    // 测试获取文件树
    tool.getFileTree(2).then(files => {
      console.log('Files:', files.length);
      files.slice(0, 20).forEach(f => console.log(f));
    });
  }
}

module.exports = { LocalSearchTool };
