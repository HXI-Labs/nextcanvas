#!/usr/bin/env node

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import { execSync } from 'child_process'
import { resolve } from 'path'

const cwd = process.cwd()

console.log('')
console.log('  ┌─────────────────────────────┐')
console.log('  │     nextcanvas setup         │')
console.log('  └─────────────────────────────┘')
console.log('')

// ─── 0. Check for Claude Code ───────────────────────────────────────────────────

let hasClaude = false
try {
  execSync('claude --version', { stdio: 'pipe' })
  hasClaude = true
} catch {}

if (!hasClaude) {
  console.log('  ⚠ Claude Code not found.')
  console.log('')
  console.log('  nextcanvas requires Claude Code to work.')
  console.log('  Install it from: https://claude.ai/download')
  console.log('')
  console.log('  After installing, run this again:')
  console.log('    npx nextcanvas-ai-init')
  console.log('')
  process.exit(1)
}

// ─── 1. Find root layout ───────────────────────────────────────────────────────

const layoutPaths = [
  'src/app/layout.tsx',
  'src/app/layout.jsx',
  'app/layout.tsx',
  'app/layout.jsx',
]

let layoutFile = null
for (const p of layoutPaths) {
  if (existsSync(resolve(cwd, p))) {
    layoutFile = p
    break
  }
}

if (!layoutFile) {
  console.error('  Could not find root layout.tsx.')
  console.error('  Make sure you run this from your Next.js project root.')
  console.error('  Looked in:', layoutPaths.join(', '))
  process.exit(1)
}

// ─── 2. Patch layout to include NextCanvas ──────────────────────────────────────

const layoutPath = resolve(cwd, layoutFile)
let layout = readFileSync(layoutPath, 'utf-8')

if (layout.includes('nextcanvas') || layout.includes('NextCanvas')) {
  console.log('  [1/5] NextCanvas already in layout ✓')
} else {
  const importStatement = `import { NextCanvas } from 'nextcanvas-ai'`

  const lines = layout.split('\n')
  let lastImportIndex = -1
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim().startsWith('import ')) {
      lastImportIndex = i
    }
  }

  if (lastImportIndex >= 0) {
    lines.splice(lastImportIndex + 1, 0, importStatement)
  } else {
    lines.unshift(importStatement)
  }
  layout = lines.join('\n')

  const component = `        {process.env.NODE_ENV === 'development' && <NextCanvas />}`

  if (layout.includes('</body>')) {
    layout = layout.replace('</body>', `${component}\n      </body>`)
  } else if (layout.includes('{children}')) {
    layout = layout.replace(
      '{children}',
      `{children}\n          ${component.trim()}`
    )
  } else {
    console.warn(
      '  Could not find </body> or {children} in layout. Add <NextCanvas /> manually.'
    )
  }

  writeFileSync(layoutPath, layout)
  console.log(`  [1/5] Added NextCanvas to ${layoutFile} ✓`)
}

// ─── 3. Register MCP server with Claude Code ────────────────────────────────────

try {
  const existing = execSync('claude mcp list', { stdio: 'pipe', cwd }).toString()
  if (existing.includes('nextcanvas')) {
    try { execSync('claude mcp remove nextcanvas', { stdio: 'pipe', cwd }) } catch {}
  }

  execSync(`claude mcp add nextcanvas -- node node_modules/nextcanvas-ai/bin/mcp.mjs`, {
    stdio: 'pipe',
    cwd,
  })
  console.log('  [2/5] Registered MCP server ✓')
} catch (err) {
  console.log('  [2/5] MCP registration failed')
  console.log('         Run manually: claude mcp add nextcanvas -- node node_modules/nextcanvas-ai/bin/mcp.mjs')
}

// ─── 4. Set up project permissions (auto-approve MCP tools + file editing) ──────

const settingsDir = resolve(cwd, '.claude')
const settingsPath = resolve(settingsDir, 'settings.json')

let settings = {}
if (existsSync(settingsPath)) {
  try {
    settings = JSON.parse(readFileSync(settingsPath, 'utf-8'))
  } catch {
    settings = {}
  }
}

if (!settings.permissions) settings.permissions = {}
if (!settings.permissions.allow) settings.permissions.allow = []

const requiredPermissions = [
  'mcp__nextcanvas__*',
  'Read',
  'Edit',
  'Write',
  'Grep',
  'Glob',
]

let permissionsAdded = false
for (const perm of requiredPermissions) {
  if (!settings.permissions.allow.includes(perm)) {
    settings.permissions.allow.push(perm)
    permissionsAdded = true
  }
}

if (permissionsAdded) {
  mkdirSync(settingsDir, { recursive: true })
  writeFileSync(settingsPath, JSON.stringify(settings, null, 2) + '\n')
  console.log('  [3/5] Auto-approve permissions set ✓')
} else {
  console.log('  [3/5] Permissions already configured ✓')
}

// ─── 5. Create/update CLAUDE.md ─────────────────────────────────────────────────

const claudeMdPath = resolve(cwd, 'CLAUDE.md')
const nextcanvasBlock = `
## nextcanvas (visual editing)

This project uses nextcanvas for visual UI editing. The nextcanvas MCP server provides tools to receive and process UI annotations from the browser.

**IMPORTANT: When the developer says "watch", "watch for annotations", "start nextcanvas", "watch UI", or anything about processing UI changes — DO NOT search for TODO/FIXME comments. Instead, use the nextcanvas MCP tools as described below.**

### How it works:
1. Call the \`watch\` MCP tool — it waits up to 60s for the developer to click an element and describe a change in their browser
2. When an annotation arrives, you get: component name, file path, line number, props, and the developer's comment
3. Read the source file at the path provided in the annotation
4. Make the requested edit
5. Call \`resolve(id)\` to mark it done — the developer sees a green checkmark in their browser
6. Call \`watch\` again immediately to wait for the next annotation

### If the request is unclear:
- Call \`reply(id, question)\` to ask the developer a question (it appears in their browser)
- Call \`watch_replies(id)\` to wait for their answer
- Then make the edit and call \`resolve(id)\`

### Available MCP tools:
- \`watch\` — Wait for new annotations (main loop)
- \`list_annotations\` — List all pending annotations
- \`get_annotation(id)\` — Get full details of one annotation
- \`acknowledge(id)\` — Tell the developer you're working on it
- \`resolve(id)\` — Mark annotation as done
- \`reply(id, message)\` — Ask a follow-up question
- \`watch_replies(id)\` — Wait for the developer's reply
- \`get_page_info\` — Get annotation count summary
`

if (existsSync(claudeMdPath)) {
  let claudeMd = readFileSync(claudeMdPath, 'utf-8')
  if (!claudeMd.includes('nextcanvas')) {
    claudeMd += '\n' + nextcanvasBlock
    writeFileSync(claudeMdPath, claudeMd)
    console.log('  [4/5] Added instructions to CLAUDE.md ✓')
  } else {
    console.log('  [4/5] CLAUDE.md already configured ✓')
  }
} else {
  writeFileSync(claudeMdPath, `# Project Instructions\n${nextcanvasBlock}`)
  console.log('  [4/5] Created CLAUDE.md ✓')
}

// ─── 6. Add dev:canvas script to package.json ───────────────────────────────────

const pkgPath = resolve(cwd, 'package.json')
try {
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf-8'))
  if (!pkg.scripts) pkg.scripts = {}

  if (!pkg.scripts['dev:canvas']) {
    pkg.scripts['dev:canvas'] = 'node node_modules/nextcanvas-ai/bin/dev.mjs'
    writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n')
    console.log('  [5/5] Added "dev:canvas" script to package.json ✓')
  } else {
    console.log('  [5/5] dev:canvas script already exists ✓')
  }
} catch (err) {
  console.log('  [5/5] Could not update package.json — add manually:')
  console.log('         "dev:canvas": "node node_modules/nextcanvas-ai/bin/dev.mjs"')
}

// ─── Done ───────────────────────────────────────────────────────────────────────

console.log('')
console.log('  Setup complete! Just run:')
console.log('')
console.log('    npm run dev:canvas')
console.log('')
console.log('  That\'s it. One command starts everything.')
console.log('  Click any element in your browser and describe the change.')
console.log('')
