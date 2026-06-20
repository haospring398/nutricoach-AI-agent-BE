import Fuse from "fuse.js";
import path from "node:path";
import { loadCsvRows } from "./csvLoader.ts";
import { buildSearchText, normalizeText, textIncludes } from "./normalizer.ts";

export type CsvRow = Record<string, string> & {
  ID?: string;
  Description?: string;
  Description_VN?: string;
  Category?: string;
};

export type StoreRow = CsvRow & {
  source_file: string;
  search_text: string;
};

export type FoodStore = {
  rows: StoreRow[];
  fuse: Fuse<StoreRow>;
};

function decorateRows(rows: CsvRow[], sourceFile: string): StoreRow[] {
  return rows.map((row) => ({
    ...row,
    source_file: sourceFile,
    search_text: buildSearchText(row)
  }));
}

export function buildFoodStore(dataDir = "dataset"): FoodStore {
  const foodPath = path.join(dataDir, "vn_food.csv");
  const dishPath = path.join(dataDir, "vn_dishes.csv");

  const foodRows = loadCsvRows<CsvRow>(foodPath);
  const dishRows = loadCsvRows<CsvRow>(dishPath);

  const rows = [
    ...decorateRows(foodRows, "vn_food.csv"),
    ...decorateRows(dishRows, "vn_dishes.csv")
  ];

  const fuse = new Fuse(rows, {
    includeScore: true,
    threshold: 0.35,
    ignoreLocation: true,
    minMatchCharLength: 2,
    keys: ["Description", "Description_VN", "Category", "ID", "search_text"]
  });

  return { rows, fuse };
}

export type MatchCandidate = {
  source_file: string;
  score: number;
  match_reason: string;
  row: StoreRow;
};

function candidateKey(row: StoreRow): string {
  return `${row.source_file}:${row.ID ?? row.Description ?? row.Description_VN ?? ""}`;
}

function addCandidate(
  map: Map<string, MatchCandidate>,
  candidate: MatchCandidate
) {
  const key = candidateKey(candidate.row);
  const existing = map.get(key);
  if (!existing || candidate.score > existing.score) {
    map.set(key, candidate);
  }
}

function exactScore(row: StoreRow, query: string): { score: number; reason: string } | null {
  const q = normalizeText(query);
  if (!q) return null;

  const candidates = [
    row.ID ?? "",
    row.Description ?? "",
    row.Description_VN ?? "",
    row.Category ?? ""
  ];

  for (const field of candidates) {
    const n = normalizeText(field);
    if (!n) continue;
    if (n === q) return { score: 100, reason: "exact match" };
    if (n.includes(q) || q.includes(n)) return { score: 92, reason: "substring match" };
  }

  return null;
}

function tokenizedText(text: string): string[] {
  return normalizeText(text)
    .split(" ")
    .filter(Boolean);
}

function ingredientBasedScore(row: StoreRow, ingredientTokens: string[]): { score: number; reason: string } | null {
  if (!ingredientTokens.length) return null;

  const rowWords = new Set(tokenizedText(row.search_text));
  let matchCount = 0;
  for (const token of ingredientTokens) {
    if (rowWords.has(token)) matchCount++;
  }

  if (!matchCount) return null;

  const score = 50 + Math.min(30, matchCount * 10) + (matchCount === ingredientTokens.length ? 5 : 0);
  return {
    score,
    reason: `ingredient-based estimate (${matchCount}/${ingredientTokens.length})`
  };
}

function buildIngredientTokens(values: string[]): string[] {
  return values
    .flatMap((value) => tokenizedText(value))
    .filter(Boolean);
}

function findIngredientBasedMatches(store: FoodStore, ingredientTokens: string[], limit = 4): MatchCandidate[] {
  const candidates: MatchCandidate[] = [];

  for (const row of store.rows) {
    const scoreData = ingredientBasedScore(row, ingredientTokens);
    if (scoreData) {
      candidates.push({
        source_file: row.source_file,
        score: scoreData.score,
        match_reason: scoreData.reason,
        row
      });
    }
  }

  return candidates
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function findMatches(store: FoodStore, queries: string[], limit = 8, ingredientHints: string[] = []): MatchCandidate[] {
  const unique = new Map<string, MatchCandidate>();
  const cleanedQueries = queries.map(normalizeText).filter(Boolean);
  const ingredientTokens = buildIngredientTokens(ingredientHints);

  for (const query of cleanedQueries) {
    for (const row of store.rows) {
      const exact = exactScore(row, query);
      if (exact) {
        addCandidate(unique, {
          source_file: row.source_file,
          score: exact.score,
          match_reason: exact.reason,
          row
        });
      }
    }

    const fuzzy = store.fuse.search(query, { limit: 8 });
    for (const result of fuzzy) {
      const rawScore = result.score ?? 1;
      const score = Math.max(0, Math.round((1 - rawScore) * 100));
      addCandidate(unique, {
        source_file: result.item.source_file,
        score,
        match_reason: "fuzzy match",
        row: result.item
      });
    }
  }

  for (const row of store.rows) {
    const rowText = row.search_text;
    for (const query of cleanedQueries) {
      if (textIncludes(rowText, query)) {
        addCandidate(unique, {
          source_file: row.source_file,
          score: 85,
          match_reason: "contains match",
          row
        });
      }
    }
  }

  const currentResults = [...unique.values()];
  const bestScore = currentResults.length ? Math.max(...currentResults.map((m) => m.score)) : 0;
  if (ingredientTokens.length && (currentResults.length === 0 || bestScore < 70)) {
    for (const match of findIngredientBasedMatches(store, ingredientTokens, 4)) {
      addCandidate(unique, match);
    }
  }

  return [...unique.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
