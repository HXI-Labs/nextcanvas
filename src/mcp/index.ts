import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { z } from 'zod'
import {
  listAnnotations,
  getAnnotation,
  acknowledge,
  resolve,
  reply,
  watchReplies,
  watch,
  getPageInfo,
} from './tools.js'

export async function startMCPServer() {
  const server = new McpServer({
    name: 'nextcanvas',
    version: '0.1.0',
  })

  // Prompt that teaches Claude the workflow
  server.prompt(
    'watch-annotations',
    'Start watching for UI annotations from the developer and process them automatically',
    () => ({
      messages: [
        {
          role: 'user' as const,
          content: {
            type: 'text' as const,
            text: `You are now in visual editing mode. The developer is clicking elements in their browser and describing changes they want.

Your workflow:
1. Call the "watch" tool to wait for annotations (it long-polls for 60 seconds)
2. When an annotation arrives, you'll get the component name, file path, line number, and the developer's comment
3. Read the source file at the given path
4. Make the requested change
5. Call "resolve" with the annotation ID to mark it done (the developer sees a green checkmark)
6. Call "watch" again immediately to wait for the next annotation

If the request is unclear:
- Call "reply" to ask the developer a question (they'll see it in their browser)
- Call "watch_replies" to wait for their answer
- Then make the edit and "resolve"

Start by calling "watch" now.`,
          },
        },
      ],
    })
  )

  server.tool(
    'list_annotations',
    'List all pending UI annotations from the developer. Auto-acknowledges them. Call this first to see what the developer wants changed.',
    {},
    async () => listAnnotations()
  )

  server.tool(
    'get_annotation',
    'Get full details of a specific annotation including component source, file path, props, styles, and bounding box.',
    { id: z.string().describe('The annotation ID (e.g. nc-1-1234567890)') },
    async ({ id }) => getAnnotation(id)
  )

  server.tool(
    'acknowledge',
    'Tell the developer you are working on their annotation. The badge in their browser will pulse amber.',
    {
      id: z.string().describe('The annotation ID'),
      message: z.string().optional().describe('Optional status message'),
    },
    async ({ id, message }) => acknowledge(id, message)
  )

  server.tool(
    'resolve',
    'Mark an annotation as done after you have edited the code. The badge turns green and fades away. The developer sees the change via Next.js Fast Refresh.',
    { id: z.string().describe('The annotation ID') },
    async ({ id }) => resolve(id)
  )

  server.tool(
    'reply',
    'Ask the developer a follow-up question about their annotation. The question appears on the annotation badge in their browser. After calling this, use watch_replies to wait for their response.',
    {
      id: z.string().describe('The annotation ID'),
      message: z.string().describe('Your question for the developer'),
    },
    async ({ id, message }) => reply(id, message)
  )

  server.tool(
    'watch_replies',
    'Wait up to 60 seconds for the developer to reply to your follow-up question. Call this after using reply.',
    { id: z.string().describe('The annotation ID to watch for replies') },
    async ({ id }) => watchReplies(id)
  )

  server.tool(
    'watch',
    `Wait up to 60 seconds for new annotations from the developer. This is your main loop — call this repeatedly to process annotations as they come in.

Workflow for each annotation:
1. Read the annotation details (component, file, line number, props)
2. If the request is clear: read the source file, make the edit, then call resolve
3. If the request is vague: call reply to ask a clarifying question, then watch_replies
4. Call watch again to wait for the next annotation`,
    {},
    async () => watch()
  )

  server.tool(
    'get_page_info',
    'Get a summary of annotation counts by status (pending, acknowledged, resolved).',
    {},
    async () => getPageInfo()
  )

  const transport = new StdioServerTransport()
  await server.connect(transport)
}
