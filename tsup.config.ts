import { defineConfig } from 'tsup'

export default defineConfig([
  {
    entry: ['src/index.ts'],
    format: ['esm'],
    dts: true,
    external: ['react', 'react-dom', 'next'],
    banner: { js: '"use client";' },
    outDir: 'dist',
  },
  {
    entry: ['src/server/index.ts', 'src/mcp/index.ts'],
    format: ['esm'],
    dts: true,
    platform: 'node',
    outDir: 'dist',
  },
])
