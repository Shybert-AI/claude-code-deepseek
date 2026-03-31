#!/bin/bash
export CLAUDE_CODE_GIT_BASH_PATH="${CLAUDE_CODE_GIT_BASH_PATH:-D:\\software\\Git\\bin\\bash.exe}"
export DEEPSEEK_API_KEY
exec bun run.js "$@"
