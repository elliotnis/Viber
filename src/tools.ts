import { z } from 'zod';
import type {
  ContextEntry,
  ContextSearchResult,
  ContextStore,
} from './types.js';

const categorySchema = z.string().min(1);
const projectSchema = z.string().min(1).optional();
const tagsSchema = z.array(z.string().min(1)).optional();
const limitSchema = z.number().int().min(1).max(50).optional();

export const rememberInputSchema = z.object({
  project: projectSchema,
  category: categorySchema,
  title: z.string().min(1),
  content: z.string().min(1),
  tags: tagsSchema,
  source: z.string().min(1).optional(),
  priority: z.number().int().min(0).max(5).optional(),
});

export const searchInputSchema = z.object({
  project: projectSchema,
  category: categorySchema.optional(),
  tags: tagsSchema,
  query: z.string().min(1),
  limit: limitSchema,
});

export const latestInputSchema = z.object({
  project: projectSchema,
  category: categorySchema,
  tags: tagsSchema,
});

export const listInputSchema = z.object({
  project: projectSchema,
  category: categorySchema.optional(),
  limit: limitSchema,
  includeArchived: z.boolean().optional(),
});

export const forgetInputSchema = z.object({
  id: z.string().uuid(),
});

export interface RememberResult {
  id: string;
  summary: string;
  category: string;
  tags: string[];
  priority: number;
}

export interface SearchResult {
  results: ContextSearchResult[];
}

export interface LatestResult {
  entry: ContextEntry | null;
  message?: string;
}

export interface ListResult {
  entries: ContextEntry[];
}

export interface ForgetResult {
  id: string;
  archived: boolean;
}

export function createToolHandlers(store: ContextStore) {
  return {
    viber_remember(input: unknown): RememberResult {
      const parsed = rememberInputSchema.parse(input);
      const entry = store.create(parsed);

      return {
        id: entry.id,
        summary: `Remembered "${entry.title}" in category "${entry.category}".`,
        category: entry.category,
        tags: entry.tags,
        priority: entry.priority,
      };
    },

    viber_search(input: unknown): SearchResult {
      const parsed = searchInputSchema.parse(input);
      return {
        results: store.search(parsed),
      };
    },

    viber_get_latest(input: unknown): LatestResult {
      const parsed = latestInputSchema.parse(input);
      const entry = store.getLatest(parsed);

      if (!entry) {
        return {
          entry: null,
          message: `No active context found for category "${parsed.category}".`,
        };
      }

      return { entry };
    },

    viber_list_context(input: unknown = {}): ListResult {
      const parsed = listInputSchema.parse(input);
      return {
        entries: store.list(parsed),
      };
    },

    viber_forget(input: unknown): ForgetResult {
      const parsed = forgetInputSchema.parse(input);
      return {
        id: parsed.id,
        archived: store.archive(parsed.id),
      };
    },
  };
}
