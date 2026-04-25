# Viber MCP

Viber MCP is a local-first context bridge for agent tools. It gives Cursor, Claude Code, OpenCode, and other MCP clients a shared interface for remembering and searching project context.

The first version runs entirely on your machine using a SQLite database at `.viber/viber.db`.

## Setup

```bash
npm install
npm run build
npm test
```

## Run Locally

```bash
npm run dev
```

By default, the server stores context in `.viber/viber.db` relative to the current working directory. To use a different path:

```bash
VIBER_DB_PATH=/absolute/path/to/viber.db npm run dev
```

## MCP Tools

- `viber_remember`: store a project/session fact, decision, schema note, or agent observation.
- `viber_search`: search active context entries.
- `viber_get_latest`: retrieve the newest active entry for a category.
- `viber_list_context`: list recent or high-priority entries.
- `viber_forget`: archive stale or incorrect context.

## MCP Resources

- `viber://context/latest`
- `viber://context/schema`
- `viber://context/architecture`

## Scripts

- `npm run dev`: start the MCP server through TSX.
- `npm run build`: compile TypeScript to `dist/`.
- `npm test`: run Vitest tests.
- `npm run inspect`: launch the MCP inspector against the local dev server.

## Shared Team Mode

This version is local-only. Multiple people share context only when their MCP servers talk to the same backend. The storage layer is isolated so a future adapter can replace local SQLite with a remote API, Postgres, pgvector, Qdrant, or another shared RAG backend without changing the MCP tool names.
