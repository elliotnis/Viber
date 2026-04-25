# Viber MCP Bridge Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a local-first MCP server that lets Cursor, Claude Code, and OpenCode read and write shared project context through stable Viber tools.

**Architecture:** The server is a TypeScript Node package with stdio MCP transport, Zod-validated tool handlers, and a SQLite storage adapter hidden behind a small repository interface. The first version runs locally using `.viber/viber.db` and leaves remote/team RAG backends as future storage adapters.

**Tech Stack:** Node.js, TypeScript, `@modelcontextprotocol/sdk`, `better-sqlite3`, Zod, Vitest, TSX.

---

## File Structure

- Create `package.json`: scripts, binary, dependencies, dev dependencies.
- Create `tsconfig.json`: TypeScript compiler settings for Node ESM output.
- Create `vitest.config.ts`: Vitest config for TypeScript tests.
- Create `src/types.ts`: shared entry, input, and result types.
- Create `src/storage.ts`: storage interface and SQLite implementation.
- Create `src/tools.ts`: validated tool handlers.
- Create `src/server.ts`: MCP stdio server, tool registration, and resource registration.
- Create `src/cli.ts`: executable entrypoint.
- Create `tests/storage.test.ts`: SQLite behavior tests.
- Create `tests/tools.test.ts`: tool handler tests.
- Create `docs/integrations.md`: Cursor, Claude Code, and OpenCode local config examples.
- Create `.gitignore`: Node and local Viber data ignores.
- Create `README.md`: local setup, scripts, and tool overview.

## Task 1: Project Scaffold

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vitest.config.ts`
- Create: `.gitignore`

- [ ] **Step 1: Write baseline config files**

Create `package.json` with the package name `viber-mcp`, binary `viber-mcp`, and scripts:

```json
{
  "name": "viber-mcp",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "bin": {
    "viber-mcp": "./dist/cli.js"
  },
  "scripts": {
    "build": "tsc -p tsconfig.json",
    "dev": "tsx src/cli.ts",
    "test": "vitest run",
    "test:watch": "vitest",
    "inspect": "npx @modelcontextprotocol/inspector npm run dev"
  },
  "dependencies": {
    "@modelcontextprotocol/sdk": "latest",
    "better-sqlite3": "latest",
    "zod": "latest"
  },
  "devDependencies": {
    "@types/better-sqlite3": "latest",
    "@types/node": "latest",
    "tsx": "latest",
    "typescript": "latest",
    "vitest": "latest"
  }
}
```

Create `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "outDir": "dist",
    "rootDir": ".",
    "types": ["node"]
  },
  "include": ["src/**/*.ts", "tests/**/*.ts", "vitest.config.ts"]
}
```

Create `vitest.config.ts`:

```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
```

Create `.gitignore`:

```gitignore
node_modules/
dist/
.viber/
.DS_Store
```

- [ ] **Step 2: Install dependencies**

Run: `npm install`

Expected: dependencies install and `package-lock.json` is created.

- [ ] **Step 3: Verify empty test baseline**

Run: `npm test -- --passWithNoTests`

Expected: Vitest exits successfully with no tests found.

## Task 2: Storage Layer With TDD

**Files:**
- Create: `src/types.ts`
- Create: `src/storage.ts`
- Create: `tests/storage.test.ts`

- [ ] **Step 1: Write failing storage tests**

Create `tests/storage.test.ts` with tests for create/search/latest/list/archive:

```ts
import { describe, expect, test } from 'vitest';
import { SqliteContextStore } from '../src/storage.js';

function createStore() {
  return new SqliteContextStore(':memory:');
}

describe('SqliteContextStore', () => {
  test('creates and searches active entries', () => {
    const store = createStore();

    const entry = store.create({
      category: 'architecture',
      title: 'Use stdio MCP',
      content: 'Cursor, Claude Code, and OpenCode launch the same stdio MCP server.',
      tags: ['mcp', 'local'],
      source: 'human',
      priority: 4,
    });

    const results = store.search({ query: 'stdio MCP', limit: 5 });

    expect(entry.id).toHaveLength(36);
    expect(results).toHaveLength(1);
    expect(results[0]?.id).toBe(entry.id);
    expect(results[0]?.contentSnippet).toContain('stdio MCP');
  });

  test('gets the latest active entry by category', () => {
    const store = createStore();

    store.create({ category: 'schema', title: 'v1', content: 'Old schema' });
    const latest = store.create({ category: 'schema', title: 'v2', content: 'New schema' });

    expect(store.getLatest({ category: 'schema' })?.id).toBe(latest.id);
  });

  test('lists high priority entries before lower priority entries', () => {
    const store = createStore();

    const low = store.create({ category: 'intent', title: 'Low', content: 'Low priority', priority: 1 });
    const high = store.create({ category: 'intent', title: 'High', content: 'High priority', priority: 5 });

    const entries = store.list({ limit: 2 });

    expect(entries.map((entry) => entry.id)).toEqual([high.id, low.id]);
  });

  test('archives entries so they disappear from active search', () => {
    const store = createStore();

    const entry = store.create({ category: 'decision', title: 'Archive me', content: 'Remove from active context' });
    store.archive(entry.id);

    expect(store.search({ query: 'Archive', limit: 5 })).toHaveLength(0);
    expect(store.list({ includeArchived: true, limit: 5 })[0]?.archivedAt).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run tests to verify RED**

Run: `npm test tests/storage.test.ts`

Expected: FAIL because `src/storage.ts` does not exist.

- [ ] **Step 3: Implement storage types and SQLite store**

Create `src/types.ts` with exported entry/input types. Create `src/storage.ts` with `SqliteContextStore` using `better-sqlite3`, creating `context_entries` and an FTS5 table, and implementing `create`, `search`, `getLatest`, `list`, and `archive`.

- [ ] **Step 4: Run tests to verify GREEN**

Run: `npm test tests/storage.test.ts`

Expected: all storage tests pass.

## Task 3: Tool Handlers With TDD

**Files:**
- Create: `src/tools.ts`
- Create: `tests/tools.test.ts`

- [ ] **Step 1: Write failing tool handler tests**

Create `tests/tools.test.ts` with tests for validated handlers:

```ts
import { describe, expect, test } from 'vitest';
import { SqliteContextStore } from '../src/storage.js';
import { createToolHandlers } from '../src/tools.js';

describe('Viber tool handlers', () => {
  test('viber_remember stores an entry and returns a compact response', () => {
    const handlers = createToolHandlers(new SqliteContextStore(':memory:'));

    const result = handlers.viber_remember({
      category: 'intent',
      title: 'Build local MCP',
      content: 'Everything must run locally first.',
      tags: ['mcp'],
      priority: 5,
    });

    expect(result.id).toHaveLength(36);
    expect(result.summary).toContain('Build local MCP');
    expect(result.category).toBe('intent');
  });

  test('viber_search returns snippets from stored context', () => {
    const handlers = createToolHandlers(new SqliteContextStore(':memory:'));

    handlers.viber_remember({
      category: 'architecture',
      title: 'SQLite store',
      content: 'Use SQLite full text search for the first local version.',
    });

    const result = handlers.viber_search({ query: 'full text', limit: 3 });

    expect(result.results).toHaveLength(1);
    expect(result.results[0]?.contentSnippet).toContain('full text');
  });

  test('viber_get_latest reports empty results clearly', () => {
    const handlers = createToolHandlers(new SqliteContextStore(':memory:'));

    expect(handlers.viber_get_latest({ category: 'schema' })).toEqual({
      entry: null,
      message: 'No active context found for category "schema".',
    });
  });

  test('viber_forget archives an entry', () => {
    const handlers = createToolHandlers(new SqliteContextStore(':memory:'));
    const created = handlers.viber_remember({ category: 'decision', title: 'Old', content: 'Old decision' });

    const forgotten = handlers.viber_forget({ id: created.id });

    expect(forgotten.archived).toBe(true);
    expect(handlers.viber_search({ query: 'Old', limit: 5 }).results).toHaveLength(0);
  });
});
```

- [ ] **Step 2: Run tests to verify RED**

Run: `npm test tests/tools.test.ts`

Expected: FAIL because `src/tools.ts` does not exist.

- [ ] **Step 3: Implement `createToolHandlers`**

Create `src/tools.ts` with Zod schemas for each tool input and handlers that call the storage interface. Invalid inputs throw descriptive errors.

- [ ] **Step 4: Run tests to verify GREEN**

Run: `npm test tests/tools.test.ts`

Expected: all tool tests pass.

## Task 4: MCP Server And CLI

**Files:**
- Create: `src/server.ts`
- Create: `src/cli.ts`
- Test: existing `tests/tools.test.ts` and `tests/storage.test.ts`

- [ ] **Step 1: Implement MCP server registration**

Create `src/server.ts` with a `createServer(store)` function that registers the five tools and three resources from the spec using the MCP SDK.

- [ ] **Step 2: Implement executable CLI**

Create `src/cli.ts` with a Node shebang, resolve the database path from `VIBER_DB_PATH` or `.viber/viber.db`, create the parent directory, instantiate `SqliteContextStore`, connect the server to `StdioServerTransport`, and start serving.

- [ ] **Step 3: Build**

Run: `npm run build`

Expected: TypeScript compiles to `dist/` with no errors.

## Task 5: Documentation

**Files:**
- Create: `README.md`
- Create: `docs/integrations.md`

- [ ] **Step 1: Write README**

Document the local setup commands, MCP tools, storage path, and how to run tests.

- [ ] **Step 2: Write integration examples**

Create `docs/integrations.md` with config examples for Cursor, Claude Code, and OpenCode using:

```json
{
  "mcpServers": {
    "viber": {
      "command": "npm",
      "args": ["run", "dev"],
      "cwd": "/Users/elliotlau/Documents/Viber"
    }
  }
}
```

Also include a built-binary example using `node /Users/elliotlau/Documents/Viber/dist/cli.js`.

## Task 6: Final Verification

**Files:**
- All project files.

- [ ] **Step 1: Run full test suite**

Run: `npm test`

Expected: all tests pass.

- [ ] **Step 2: Run full build**

Run: `npm run build`

Expected: TypeScript compiles with no errors.

- [ ] **Step 3: Check git status**

Run: `git status --short`

Expected: only intentional project files are untracked or modified.

## Self-Review

Spec coverage:

- Local stdio MCP server: covered by Task 4.
- SQLite `.viber/viber.db`: covered by Tasks 2 and 4.
- Five MCP tools: covered by Tasks 3 and 4.
- Three MCP resources: covered by Task 4.
- Local config docs for Cursor, Claude Code, and OpenCode: covered by Task 5.
- Tests: covered by Tasks 2, 3, and 6.
- Future shared backend boundary: covered by the spec and storage interface in Task 2.

Placeholder scan: no placeholder instructions remain.

Type consistency: tool names, entry fields, and command names match the design spec.
