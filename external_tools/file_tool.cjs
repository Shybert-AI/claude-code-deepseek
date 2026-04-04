#!/usr/bin/env node

/**
 * External File Tool for Claude Code with DeepSeek
 * 使用 Git Bash 执行文件操作
 */

const { spawn } = require('child_process');
const path = require('path');

const BASH_PATH = process.env.CLAUDE_CODE_GIT_BASH_PATH || 'D:\\software\\Git\\bin\\bash.exe';

function execBash(command, cwd = process.cwd()) {
  return new Promise((resolve) => {
    const child = spawn(BASH_PATH, ['-c', command], {
      cwd: cwd,
      env: process.env,
      shell: false,
    });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (data) => { stdout += data.toString(); });
    child.stderr.on('data', (data) => { stderr += data.toString(); });

    child.on('close', (code) => {
      resolve({ success: code === 0, stdout: stdout.trim(), stderr: stderr.trim(), exitCode: code });
    });
    child.on('error', (err) => {
      resolve({ success: false, stdout: '', stderr: err.message });
    });
  });
}

async function handleRequest(request) {
  const { action, params, cwd } = request;
  const workDir = cwd || process.cwd();

  try {
    switch (action) {
      case 'read_file': {
        const filePath = (params.path || '').replace(/\\/g, '/');
        const result = await execBash(`cat "${filePath}"`, workDir);
        return result;
      }

      case 'write_file': {
        const filePath = (params.path || '').replace(/\\/g, '/');
        const content = params.content || '';
        const result = await execBash(`cat > "${filePath}" << 'TOOL_EOF'\n${content}\nTOOL_EOF`, workDir);
        return result;
      }

      case 'list_dir': {
        const dirPath = (params.path || '.').replace(/\\/g, '/');
        const result = await execBash(`ls -la "${dirPath}"`, workDir);
        return result;
      }

      case 'exists': {
        const filePath = (params.path || '').replace(/\\/g, '/');
        const result = await execBash(`test -e "${filePath}" && echo "true" || echo "false"`, workDir);
        return { ...result, stdout: result.stdout === 'true' };
      }

      case 'mkdir': {
        const dirPath = (params.path || '').replace(/\\/g, '/');
        const result = await execBash(`mkdir -p "${dirPath}"`, workDir);
        return result;
      }

      case 'rm': {
        const filePath = (params.path || '').replace(/\\/g, '/');
        const result = await execBash(`rm -rf "${filePath}"`, workDir);
        return result;
      }

      case 'exec': {
        const command = params.command || '';
        const result = await execBash(command, workDir);
        return result;
      }

      default:
        return { success: false, stderr: `Unknown action: ${action}` };
    }
  } catch (err) {
    return { success: false, stderr: err.message };
  }
}

process.stdin.setEncoding('utf8');

let buffer = '';

process.stdin.on('data', (chunk) => { buffer += chunk; });

process.stdin.on('end', async () => {
  try {
    const request = JSON.parse(buffer.trim());
    const result = await handleRequest(request);
    console.log(JSON.stringify(result));
  } catch (err) {
    console.log(JSON.stringify({ success: false, stderr: err.message }));
  }
});

process.on('SIGTERM', () => process.exit(0));
process.on('SIGINT', () => process.exit(0));