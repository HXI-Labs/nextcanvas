#!/usr/bin/env node

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import { execSync } from 'child_process'
import { resolve } from 'path'
import { createInterface } from 'readline'

const cwd = process.cwd()

function ask(question, options) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout })
    console.log('')
    console.log(`  ${question}`)
    options.forEach((opt, i) => {
      console.log(`    ${i + 1}. ${opt.label}`)
    })
    console.log('')
    rl.question('  Choose (number): ', (answer) => {
      rl.close()
      const idx = parseInt(answer) - 1
      if (idx >= 0 && idx < options.length) {
        resolve(options[idx])
      } else {
        resolve(options[0])
      }
    })
  })
}

console.log('')
console.log('  ┌─────────────────────────────┐')
console.log('  │     nextcanvas-ai setup      │')
console.log('  └─────────────────────────────┘')

// ─── 0. Check for Claude Code ───────────────────────────────────────────────────

let hasClaude = false
try {
  execSync('claude --version', { stdio: 'pipe' })
  hasClaude = true
} catch {}

if (!hasClaude) {
  console.log('')
  console.log('  ⚠ Claude Code not found.')
  console.log('')
  console.log('  nextcanvas-ai requires Claude Code to work.')
  console.log('  Install it from: https://claude.ai/download')
  console.log('')
  console.log('  After installing, run this again:')
  console.log('    npx nextcanvas-ai-init')
  console.log('')
  process.exit(1)
}

// ─── 1. Detect or ask for framework ─────────────────────────────────────────────

const frameworks = [
  {
    id: 'nextjs-app',
    label: 'Next.js (App Router)',
    files: ['app/layout.tsx', 'app/layout.jsx', 'src/app/layout.tsx', 'src/app/layout.jsx'],
    detect: () => existsSync(resolve(cwd, 'next.config.ts')) || existsSync(resolve(cwd, 'next.config.js')) || existsSync(resolve(cwd, 'next.config.mjs')),
  },
  {
    id: 'nextjs-pages',
    label: 'Next.js (Pages Router)',
    files: ['pages/_app.tsx', 'pages/_app.jsx', 'src/pages/_app.tsx', 'src/pages/_app.jsx'],
    detect: () => false, // only via file detection
  },
  {
    id: 'vite',
    label: 'Vite + React',
    files: ['src/main.tsx', 'src/main.jsx', 'src/App.tsx', 'src/App.jsx'],
    detect: () => existsSync(resolve(cwd, 'vite.config.ts')) || existsSync(resolve(cwd, 'vite.config.js')),
  },
  {
    id: 'remix',
    label: 'Remix',
    files: ['app/root.tsx', 'app/root.jsx'],
    detect: () => {
      try {
        const pkg = JSON.parse(readFileSync(resolve(cwd, 'package.json'), 'utf-8'))
        return !!pkg.dependencies?.['@remix-run/react']
      } catch { return false }
    },
  },
  {
    id: 'cra',
    label: 'Create React App',
    files: ['src/App.tsx', 'src/App.jsx', 'src/index.tsx', 'src/index.jsx'],
    detect: () => {
      try {
        const pkg = JSON.parse(readFileSync(resolve(cwd, 'package.json'), 'utf-8'))
        return !!pkg.dependencies?.['react-scripts']
      } catch { return false }
    },
  },
  {
    id: 'manual',
    label: 'Other / Manual setup',
    files: [],
    detect: () => false,
  },
]

// Try auto-detection first
let framework = null
for (const fw of frameworks) {
  if (fw.id === 'manual') continue
  if (fw.detect()) {
    // Verify entry file exists
    const entryFile = fw.files.find((f) => existsSync(resolve(cwd, f)))
    if (entryFile) {
      framework = { ...fw, entryFile }
      break
    }
  }
}

// If no auto-detection, check files directly
if (!framework) {
  for (const fw of frameworks) {
    if (fw.id === 'manual') continue
    const entryFile = fw.files.find((f) => existsSync(resolve(cwd, f)))
    if (entryFile) {
      framework = { ...fw, entryFile }
      break
    }
  }
}

// If still nothing, ask the user
if (!framework) {
  const choice = await ask('Which framework are you using?', frameworks.map((fw) => ({
    label: fw.label,
    value: fw,
  })))
  framework = choice.value

  if (framework.id !== 'manual') {
    const entryFile = framework.files.find((f) => existsSync(resolve(cwd, f)))
    if (entryFile) {
      framework = { ...framework, entryFile }
    } else {
      console.log('')
      console.log(`  Could not find entry file for ${framework.label}.`)
      console.log(`  Looked in: ${framework.files.join(', ')}`)
      framework = { ...frameworks.find((f) => f.id === 'manual') }
    }
  }
} else {
  console.log(``)
  console.log(`  Detected: ${framework.label}`)
}

// ─── 2. Patch entry file to include NextCanvas ──────────────────────────────────

if (framework.id === 'manual' || !framework.entryFile) {
  console.log('')
  console.log('  [1/5] Add this to your root component manually:')
  console.log('')
  console.log("    import { NextCanvas } from 'nextcanvas-ai'")
  console.log('')
  console.log('    // Inside your JSX:')
  console.log("    {process.env.NODE_ENV === 'development' && <NextCanvas />}")
  console.log('')
} else {
  const entryPath = resolve(cwd, framework.entryFile)
  let content = readFileSync(entryPath, 'utf-8')

  if (content.includes('nextcanvas') || content.includes('NextCanvas')) {
    console.log(`  [1/5] NextCanvas already in ${framework.entryFile} ✓`)
  } else {
    // Add import
    const importStatement = `import { NextCanvas } from 'nextcanvas-ai'`
    const lines = content.split('\n')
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
    content = lines.join('\n')

    // Add component based on framework
    const component = `{process.env.NODE_ENV === 'development' && <NextCanvas />}`

    if (framework.id === 'nextjs-app') {
      if (content.includes('</body>')) {
        content = content.replace('</body>', `        ${component}\n      </body>`)
      } else if (content.includes('{children}')) {
        content = content.replace('{children}', `{children}\n          ${component}`)
      }
    } else if (framework.id === 'nextjs-pages') {
      // Pages router: add after <Component {...pageProps} />
      if (content.includes('<Component')) {
        content = content.replace(
          /(<Component[^/]*\/>)/,
          `$1\n        ${component}`
        )
      }
    } else if (framework.id === 'remix') {
      // Remix: add before </body> or after <Outlet />
      if (content.includes('</body>')) {
        content = content.replace('</body>', `        ${component}\n      </body>`)
      } else if (content.includes('<Outlet')) {
        content = content.replace(
          /(<Outlet[^/]*\/>)/,
          `$1\n          ${component}`
        )
      }
    } else if (framework.id === 'vite' || framework.id === 'cra') {
      // Vite/CRA: if it's main.tsx, wrap in the render; if App.tsx, add inside return
      if (framework.entryFile.includes('main.')) {
        // Don't modify main.tsx — tell user to add to App instead
        console.log(`  [1/5] Add this inside your App component:`)
        console.log(`         ${component}`)
        content = null // skip writing
      } else {
        // App.tsx — add before the last closing tag
        const returnMatch = content.match(/return\s*\(\s*\n/)
        if (returnMatch) {
          const idx = content.indexOf(returnMatch[0]) + returnMatch[0].length
          // Find the first JSX line and add after it
          content = content.slice(0, idx) + `      ${component}\n` + content.slice(idx)
        }
      }
    }

    if (content !== null) {
      writeFileSync(entryPath, content)
      console.log(`  [1/5] Added NextCanvas to ${framework.entryFile} ✓`)
    }
  }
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
} catch {
  console.log('  [2/5] MCP registration failed')
  console.log('         Run manually: claude mcp add nextcanvas -- node node_modules/nextcanvas-ai/bin/mcp.mjs')
}

// ─── 4. Set up project permissions ──────────────────────────────────────────────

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
} catch {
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
