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
