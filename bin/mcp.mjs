#!/usr/bin/env node

import { startServer } from '../dist/server/index.js'
import { startMCPServer } from '../dist/mcp/index.js'

// Start HTTP server for browser <-> MCP communication
startServer()

// Start MCP server on stdio for Claude Code
startMCPServer().catch((err) => {
  console.error('[nextcanvas] Fatal:', err)
  process.exit(1)
})
