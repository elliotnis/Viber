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
