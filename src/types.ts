export type ContextCategory =
  | 'schema'
  | 'architecture'
  | 'intent'
  | 'decision'
  | 'file'
  | 'agent-note'
  | 'runbook'
  | string;

export interface ContextEntry {
  id: string;
  project: string;
  category: ContextCategory;
  title: string;
  content: string;
  tags: string[];
  source: string;
  priority: number;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}

export interface ContextSearchResult extends ContextEntry {
  contentSnippet: string;
}

export interface CreateContextInput {
  project?: string;
  category: ContextCategory;
  title: string;
  content: string;
  tags?: string[];
  source?: string;
  priority?: number;
}

export interface SearchContextInput {
  project?: string;
  category?: ContextCategory;
  tags?: string[];
  query: string;
  limit?: number;
}

export interface LatestContextInput {
  project?: string;
  category: ContextCategory;
  tags?: string[];
}

export interface ListContextInput {
  project?: string;
  category?: ContextCategory;
  limit?: number;
  includeArchived?: boolean;
}

export interface ContextStore {
  create(input: CreateContextInput): ContextEntry;
  search(input: SearchContextInput): ContextSearchResult[];
  getLatest(input: LatestContextInput): ContextEntry | null;
  list(input: ListContextInput): ContextEntry[];
  archive(id: string): boolean;
}
