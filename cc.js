#!/usr/bin/env bun
process.argv = [process.argv[0], 'src/main.tsx', ...process.argv.slice(2)]
await import('./src/main.tsx')
