import Database from 'better-sqlite3';
import { randomUUID } from 'node:crypto';
import { dirname } from 'node:path';
import { mkdirSync } from 'node:fs';
import type {
  ContextEntry,
  ContextSearchResult,
  ContextStore,
  CreateContextInput,
  LatestContextInput,
  ListContextInput,
  SearchContextInput,
} from './types.js';

interface EntryRow {
  id: string;
  project: string;
  category: string;
  title: string;
  content: string;
  tags: string;
  source: string;
  priority: number;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
}

const DEFAULT_PROJECT = 'viber';
const DEFAULT_SOURCE = 'unknown';
const DEFAULT_LIMIT = 10;

export class SqliteContextStore implements ContextStore {
  private readonly db: Database.Database;

  constructor(dbPath: string) {
    if (dbPath !== ':memory:') {
      mkdirSync(dirname(dbPath), { recursive: true });
    }

    this.db = new Database(dbPath);
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('foreign_keys = ON');
    this.migrate();
  }

  create(input: CreateContextInput): ContextEntry {
    const now = new Date().toISOString();
    const entry: ContextEntry = {
      id: randomUUID(),
      project: input.project ?? DEFAULT_PROJECT,
      category: input.category,
      title: input.title,
      content: input.content,
      tags: input.tags ?? [],
      source: input.source ?? DEFAULT_SOURCE,
      priority: input.priority ?? 0,
      createdAt: now,
      updatedAt: now,
      archivedAt: null,
    };

    const insertEntry = this.db.prepare(`
      INSERT INTO context_entries (
        id, project, category, title, content, tags, source, priority, created_at, updated_at, archived_at
      ) VALUES (
        @id, @project, @category, @title, @content, @tags, @source, @priority, @createdAt, @updatedAt, @archivedAt
      )
    `);

    const insertFts = this.db.prepare(`
      INSERT INTO context_entries_fts (entry_id, title, content, category, tags)
      VALUES (@id, @title, @content, @category, @tagsText)
    `);

    const transaction = this.db.transaction(() => {
      insertEntry.run({ ...entry, tags: JSON.stringify(entry.tags) });
      insertFts.run({
        id: entry.id,
        title: entry.title,
        content: entry.content,
        category: entry.category,
        tagsText: entry.tags.join(' '),
      });
    });

    transaction();
    return entry;
  }

  search(input: SearchContextInput): ContextSearchResult[] {
    const limit = input.limit ?? DEFAULT_LIMIT;
    const rows = this.db
      .prepare(
        `
        SELECT e.*
        FROM context_entries_fts f
        JOIN context_entries e ON e.id = f.entry_id
        WHERE context_entries_fts MATCH @query
          AND e.archived_at IS NULL
          AND (@project IS NULL OR e.project = @project)
          AND (@category IS NULL OR e.category = @category)
        ORDER BY bm25(context_entries_fts), e.priority DESC, e.updated_at DESC, e.rowid DESC
        LIMIT @limit
      `,
      )
      .all({
        query: input.query,
        project: input.project ?? null,
        category: input.category ?? null,
        limit,
      }) as EntryRow[];

    return rows.map((row) => ({
      ...this.mapRow(row),
      contentSnippet: this.createSnippet(row.content, input.query),
    })).filter((entry) => this.matchesTags(entry.tags, input.tags));
  }

  getLatest(input: LatestContextInput): ContextEntry | null {
    const rows = this.db
      .prepare(
        `
        SELECT *
        FROM context_entries
        WHERE category = @category
          AND archived_at IS NULL
          AND (@project IS NULL OR project = @project)
        ORDER BY updated_at DESC, rowid DESC
        LIMIT 20
      `,
      )
      .all({
        category: input.category,
        project: input.project ?? null,
      }) as EntryRow[];

    const row = rows.map((candidate) => this.mapRow(candidate)).find((entry) => this.matchesTags(entry.tags, input.tags));
    return row ?? null;
  }

  list(input: ListContextInput = {}): ContextEntry[] {
    const rows = this.db
      .prepare(
        `
        SELECT *
        FROM context_entries
        WHERE (@includeArchived = 1 OR archived_at IS NULL)
          AND (@project IS NULL OR project = @project)
          AND (@category IS NULL OR category = @category)
        ORDER BY priority DESC, updated_at DESC, rowid DESC
        LIMIT @limit
      `,
      )
      .all({
        includeArchived: input.includeArchived ? 1 : 0,
        project: input.project ?? null,
        category: input.category ?? null,
        limit: input.limit ?? DEFAULT_LIMIT,
      }) as EntryRow[];

    return rows.map((row) => this.mapRow(row));
  }

  archive(id: string): boolean {
    const now = new Date().toISOString();
    const result = this.db
      .prepare(
        `
        UPDATE context_entries
        SET archived_at = @archivedAt, updated_at = @archivedAt
        WHERE id = @id AND archived_at IS NULL
      `,
      )
      .run({ id, archivedAt: now });

    return result.changes > 0;
  }

  private migrate(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS context_entries (
        id TEXT PRIMARY KEY,
        project TEXT NOT NULL,
        category TEXT NOT NULL,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        tags TEXT NOT NULL,
        source TEXT NOT NULL,
        priority INTEGER NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        archived_at TEXT
      );

      CREATE VIRTUAL TABLE IF NOT EXISTS context_entries_fts
      USING fts5(entry_id UNINDEXED, title, content, category, tags);

      CREATE INDEX IF NOT EXISTS idx_context_entries_project_category
      ON context_entries(project, category);

      CREATE INDEX IF NOT EXISTS idx_context_entries_updated_at
      ON context_entries(updated_at);
    `);
  }

  private mapRow(row: EntryRow): ContextEntry {
    return {
      id: row.id,
      project: row.project,
      category: row.category,
      title: row.title,
      content: row.content,
      tags: JSON.parse(row.tags) as string[],
      source: row.source,
      priority: row.priority,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      archivedAt: row.archived_at,
    };
  }

  private matchesTags(entryTags: string[], requestedTags?: string[]): boolean {
    if (!requestedTags?.length) {
      return true;
    }

    return requestedTags.every((tag) => entryTags.includes(tag));
  }

  private createSnippet(content: string, query: string): string {
    const firstTerm = query.split(/\s+/).find(Boolean)?.toLowerCase();
    if (!firstTerm) {
      return content.slice(0, 240);
    }

    const index = content.toLowerCase().indexOf(firstTerm);
    if (index === -1) {
      return content.slice(0, 240);
    }

    const start = Math.max(0, index - 80);
    const end = Math.min(content.length, index + firstTerm.length + 160);
    return content.slice(start, end);
  }
}
