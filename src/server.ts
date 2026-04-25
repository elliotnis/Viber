import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { CallToolResult, ReadResourceResult } from '@modelcontextprotocol/sdk/types.js';
import type { ContextStore } from './types.js';
import {
  createToolHandlers,
  forgetInputSchema,
  latestInputSchema,
  listInputSchema,
  rememberInputSchema,
  searchInputSchema,
} from './tools.js';

export function createServer(store: ContextStore): McpServer {
  const server = new McpServer({
    name: 'viber-mcp',
    version: '0.1.0',
  });

  const handlers = createToolHandlers(store);

  server.registerTool(
    'viber_remember',
    {
      title: 'Remember Viber Context',
      description: 'Store a project/session fact, decision, schema note, or agent observation in Viber context.',
      inputSchema: rememberInputSchema.shape,
    },
    (input) => toJsonToolResult(handlers.viber_remember(input)),
  );

  server.registerTool(
    'viber_search',
    {
      title: 'Search Viber Context',
      description: 'Search active Viber context entries by query, category, tags, project, and recency.',
      inputSchema: searchInputSchema.shape,
    },
    (input) => toJsonToolResult(handlers.viber_search(input)),
  );

  server.registerTool(
    'viber_get_latest',
    {
      title: 'Get Latest Viber Context',
      description: 'Retrieve the newest active Viber context entry for a category.',
      inputSchema: latestInputSchema.shape,
    },
    (input) => toJsonToolResult(handlers.viber_get_latest(input)),
  );

  server.registerTool(
    'viber_list_context',
    {
      title: 'List Viber Context',
      description: 'List recent or high-priority Viber context entries.',
      inputSchema: listInputSchema.shape,
    },
    (input) => toJsonToolResult(handlers.viber_list_context(input)),
  );

  server.registerTool(
    'viber_forget',
    {
      title: 'Forget Viber Context',
      description: 'Archive a stale or incorrect Viber context entry.',
      inputSchema: forgetInputSchema.shape,
    },
    (input) => toJsonToolResult(handlers.viber_forget(input)),
  );

  server.registerResource(
    'latest-viber-context',
    'viber://context/latest',
    {
      title: 'Latest Viber Context',
      description: 'Recent high-priority context across categories.',
      mimeType: 'application/json',
    },
    (uri) => resourceJson(uri, handlers.viber_list_context({ limit: 10 })),
  );

  server.registerResource(
    'latest-viber-schema',
    'viber://context/schema',
    {
      title: 'Latest Viber Schema Context',
      description: 'Latest schema context entry.',
      mimeType: 'application/json',
    },
    (uri) => resourceJson(uri, handlers.viber_get_latest({ category: 'schema' })),
  );

  server.registerResource(
    'latest-viber-architecture',
    'viber://context/architecture',
    {
      title: 'Latest Viber Architecture Context',
      description: 'Latest architecture context entry.',
      mimeType: 'application/json',
    },
    (uri) => resourceJson(uri, handlers.viber_get_latest({ category: 'architecture' })),
  );

  return server;
}

function toJsonToolResult(value: unknown): CallToolResult {
  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify(value, null, 2),
      },
    ],
  };
}

function resourceJson(uri: URL, value: unknown): ReadResourceResult {
  return {
    contents: [
      {
        uri: uri.href,
        mimeType: 'application/json',
        text: JSON.stringify(value, null, 2),
      },
    ],
  };
}
