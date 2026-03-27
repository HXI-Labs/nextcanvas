#!/usr/bin/env node

import { spawn, execSync } from 'child_process'
import { readFileSync } from 'fs'
import { resolve } from 'path'

const cwd = process.cwd()

// ─── Check for Claude Code ──────────────────────────────────────────────────────

let hasClaude = false
try {
  execSync('claude --version', { stdio: 'pipe' })
  hasClaude = true
} catch {}

if (!hasClaude) {
  console.log('')
  console.log('  ⚠ Claude Code not found.')
  console.log('')
  console.log('  nextcanvas requires Claude Code to edit your code.')
  console.log('  Install it from: https://claude.ai/download')
  console.log('')
  console.log('  Starting Next.js without Claude Code...')
  console.log('  The overlay will load but annotations won\'t be processed.')
  console.log('')
}

// ─── Detect the existing dev command ────────────────────────────────────────────

let devCommand = 'next dev'
try {
  const pkg = JSON.parse(readFileSync(resolve(cwd, 'package.json'), 'utf-8'))
  if (pkg.scripts?.dev) {
    devCommand = pkg.scripts.dev
  }
} catch {}

console.log('')
console.log('  ┌─────────────────────────────┐')
console.log('  │     nextcanvas              │')
console.log('  └─────────────────────────────┘')
console.log('')
console.log('  Starting Next.js...')
console.log('')

// ─── Start Next.js dev server ───────────────────────────────────────────────────

const nextProcess = spawn('sh', ['-c', devCommand], {
  cwd,
  stdio: ['ignore', 'pipe', 'pipe'],
  env: { ...process.env },
})

nextProcess.stdout.on('data', (data) => {
  const line = data.toString().trim()
  if (line) process.stdout.write(`  ${line}\n`)
})

nextProcess.stderr.on('data', (data) => {
  const line = data.toString().trim()
  if (line) process.stderr.write(`  ${line}\n`)
})

// ─── Wait for Next.js to be ready, then start Claude Code ──────────────────────

let nextReady = false
let claudeStarted = false

function startClaude() {
  if (claudeStarted || !hasClaude) return
  claudeStarted = true

  console.log('')
  console.log('  Starting Claude Code in watch mode...')
  console.log('  ─────────────────────────────────────')
  console.log('')

  const claudeProcess = spawn(
    'claude',
    ['--print', 'Call the nextcanvas watch MCP tool. When an annotation arrives, read the source file, make the requested edit, call resolve, then call watch again. Repeat this loop.'],
    {
      cwd,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env },
    }
  )

  claudeProcess.stdout.on('data', (data) => {
    const line = data.toString().trim()
    if (line) process.stdout.write(`  [claude] ${line}\n`)
  })

  claudeProcess.stderr.on('data', (data) => {
    const line = data.toString().trim()
    if (line) process.stderr.write(`  [claude] ${line}\n`)
  })

  claudeProcess.on('error', (err) => {
    console.error('')
    console.error('  ⚠ Could not start Claude Code.')
    if (err.code === 'ENOENT') {
      console.error('  Claude Code is not installed or not in your PATH.')
      console.error('  Install it from: https://claude.ai/download')
    } else {
      console.error(`  Error: ${err.message}`)
    }
    console.error('')
    console.error('  Next.js is still running — you can use your app normally.')
    console.error('  To use nextcanvas, install Claude Code and restart.')
    console.error('')
    claudeStarted = false
  })

  claudeProcess.on('close', (code) => {
    if (code === 0 && !shuttingDown) {
      console.log('  [claude] Watch cycle ended, restarting...')
      claudeStarted = false
      setTimeout(startClaude, 1000)
    } else if (code !== 0 && !shuttingDown) {
      console.log('')
      console.log(`  [claude] Exited with code ${code}. Next.js is still running.`)
      console.log('  To restart Claude: claude "Call the nextcanvas watch tool"')
      console.log('')
      claudeStarted = false
    }
  })

  processes.push(claudeProcess)
}

// Listen for Next.js ready signal
const readyPatterns = ['Ready in', 'ready in', 'started server on', 'Local:']

const checkReady = (data) => {
  const text = data.toString()
  if (!nextReady && readyPatterns.some((p) => text.includes(p))) {
    nextReady = true
    if (hasClaude) {
      setTimeout(startClaude, 2000)
    } else {
      console.log('')
      console.log('  Next.js is ready. Install Claude Code to enable visual editing.')
      console.log('')
    }
  }
}

nextProcess.stdout.on('data', checkReady)
nextProcess.stderr.on('data', checkReady)

// Fallback: start Claude after 15s
setTimeout(() => {
  if (!claudeStarted && hasClaude) {
    console.log('  Starting Claude Code (timeout fallback)...')
    startClaude()
  }
}, 15000)

// ─── Cleanup on exit ────────────────────────────────────────────────────────────

let shuttingDown = false
const processes = [nextProcess]

function cleanup() {
  if (shuttingDown) return
  shuttingDown = true
  console.log('\n  Shutting down...')

  for (const p of processes) {
    try { p.kill('SIGTERM') } catch {}
  }

  setTimeout(() => {
    for (const p of processes) {
      try { p.kill('SIGKILL') } catch {}
    }
    process.exit(0)
  }, 3000)
}

process.on('SIGINT', cleanup)
process.on('SIGTERM', cleanup)

nextProcess.on('close', () => {
  if (!shuttingDown) cleanup()
})
