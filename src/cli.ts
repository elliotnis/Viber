#!/usr/bin/env node
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { resolve } from 'node:path';
import { createServer } from './server.js';
import { SqliteContextStore } from './storage.js';

async function main(): Promise<void> {
  const dbPath = process.env.VIBER_DB_PATH ?? resolve(process.cwd(), '.viber', 'viber.db');
  const store = new SqliteContextStore(dbPath);
  const server = createServer(store);
  const transport = new StdioServerTransport();

  await server.connect(transport);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.stack ?? error.message : String(error);
  console.error(message);
  process.exit(1);
});
