@echo off
REM Claude Code CLI Wrapper
REM Usage: cc "your prompt" [--print] [--system-prompt "prompt"]

REM Set default git-bash path if not set
if "%CLAUDE_CODE_GIT_BASH_PATH%"=="" (
    set "CLAUDE_CODE_GIT_BASH_PATH=D:\software\Git\bin\bash.exe"
)

REM Run with bun
bun "%~dp0run.js" %*
