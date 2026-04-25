# Viber MCP Bridge Design

## Goal

Build a local-first MCP server that gives Cursor, Claude Code, OpenCode, and similar agent tools a shared context interface for project memory. The first version runs fully on one machine with durable local storage, while keeping the architecture ready for a shared remote RAG backend later.

## Context

The repository is currently empty, so this is a greenfield implementation. The user wants the MCP server method implemented using Superpowers and wants everything runnable locally at first.

The product idea is a "shared file consciousness": agents and humans should be able to remember project facts, decisions, schema changes, active intent, and observations in one place, then retrieve that context from any supported tool.

## Users And Clients

The first supported clients are:

- Cursor, using a local MCP server command in its MCP configuration.
- Claude Code, using a local MCP server command.
- OpenCode, using a local MCP server command.

The MCP server will expose the same tool names to every client so agents can share a stable mental model:

- `viber_remember`
- `viber_search`
- `viber_get_latest`
- `viber_list_context`
- `viber_forget`

## Architecture

The initial system has three layers:

1. MCP transport layer: a stdio MCP server that tools can launch locally.
2. Application layer: tool handlers that validate input, apply business rules, and return compact agent-friendly responses.
3. Storage layer: a local SQLite database stored under `.viber/viber.db`.

The storage layer will be hidden behind a TypeScript interface so it can later be swapped for Postgres, pgvector, Qdrant, Chroma, or a remote API without changing the MCP tool surface.

## Data Model

Each context entry stores:

- `id`: stable unique identifier.
- `project`: project or repository namespace, defaulting to the current repo name.
- `category`: structured bucket such as `schema`, `architecture`, `intent`, `decision`, `file`, `agent-note`, or `runbook`.
- `title`: short human-readable summary.
- `content`: full text content to retrieve.
- `tags`: optional list of strings.
- `source`: optional origin such as `cursor`, `claude-code`, `opencode`, `human`, or `import`.
- `priority`: integer from 0 to 5, where higher means more important.
- `createdAt`: ISO timestamp.
- `updatedAt`: ISO timestamp.
- `archivedAt`: nullable ISO timestamp for soft deletes.

The first version uses SQLite full-text search for local retrieval. Embeddings are intentionally deferred until the MCP contract and local workflow are stable.

## MCP Tools

### `viber_remember`

Stores a new context entry.

Required input:

- `category`
- `title`
- `content`

Optional input:

- `project`
- `tags`
- `source`
- `priority`

Response:

- The created `id`
- A compact summary of what was stored
- The entry category, tags, and priority

### `viber_search`

Searches active context entries.

Required input:

- `query`

Optional input:

- `project`
- `category`
- `tags`
- `limit`

Response:

- Ranked matching entries with `id`, `title`, `category`, `contentSnippet`, `tags`, `source`, and timestamps.

### `viber_get_latest`

Retrieves the newest active entry for a category.

Required input:

- `category`

Optional input:

- `project`
- `tags`

Response:

- The latest matching entry or a clear empty result.

### `viber_list_context`

Lists recent or high-priority context.

Optional input:

- `project`
- `category`
- `limit`
- `includeArchived`

Response:

- Recent entries sorted by priority and update time.

### `viber_forget`

Archives an entry instead of physically deleting it.

Required input:

- `id`

Response:

- Confirmation that the entry was archived.

## MCP Resources

Expose read-only resources for MCP clients with resource browsing:

- `viber://context/latest`: recent high-priority context across categories.
- `viber://context/schema`: latest schema notes.
- `viber://context/architecture`: latest architecture notes.

These resources are convenience views over the same SQLite data.

## Local Developer Experience

The repository will provide:

- `npm install` to install dependencies.
- `npm run build` to compile TypeScript.
- `npm test` to run storage and handler tests.
- `npm run dev` to start the MCP server in development mode.
- `npm run inspect` to run the MCP inspector against the local server.

The package will expose a binary command named `viber-mcp`, so config snippets can use a stable command.

## Integration Configuration

Documentation will include config examples for:

- Cursor MCP configuration.
- Claude Code MCP configuration.
- OpenCode MCP configuration.

Each example should run the local server from this repository and point it at the local `.viber` data directory.

## Shared Team Consciousness Later

The local SQLite version is a single-user node. Multiple people can only share the same context if their tools talk to the same backend.

The future shared architecture will keep the MCP tool names unchanged while replacing the local storage adapter with one of these:

- Remote Viber API backed by Postgres and full-text search.
- Remote Viber API backed by Postgres plus pgvector.
- Self-hosted LAN deployment with Docker and a shared SQLite/Postgres volume.

In that version, each user still configures Cursor, Claude Code, or OpenCode with a Viber MCP server. The local MCP server can either connect directly to the hosted API or the hosted service can expose remote MCP if the clients support it. Writes from one user become visible to other users because all clients read and write through the same backend.

## Error Handling

Tool handlers will return clear MCP errors for invalid inputs and compact empty-state messages for no search results. Storage failures will include enough context to debug locally without dumping sensitive content into error messages.

## Testing

The first implementation will include:

- Storage tests for create, search, latest, list, and archive behavior.
- Tool handler tests for validation and response shape.
- A smoke test or documented manual test that starts the MCP server locally and calls the tools.

## Non-Goals For First Version

- Cloud sync.
- Authentication.
- Embedding generation.
- Vector database integration.
- UI dashboard.
- Real-time notifications or webhooks.
- Automatic indexing of the entire codebase.

These are intentionally deferred so the local MCP contract is small, reliable, and easy to run.
