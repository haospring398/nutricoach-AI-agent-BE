import { AppState } from "../graph/state.ts";
import { findMatches }
from "../services/foodStore.ts";

import type { FoodStore }
from "../services/foodStore.ts";

function buildQueries(state: any): string[] {
  const extraction = state.extraction;
  const queries: string[] = [];

  if (state.question) queries.push(state.question);

  for (const food of extraction?.foods ?? []) {
    if (food.vietnamese_name) queries.push(food.vietnamese_name);
    if (food.english_name) queries.push(food.english_name);
    if (food.category) queries.push(food.category);
    for (const item of food.visible_ingredients ?? []) queries.push(item);
    for (const item of food.detected_text ?? []) queries.push(item);
    if (food.estimated_portion) queries.push(food.estimated_portion);
  }

  if (extraction?.image_summary) queries.push(extraction.image_summary);

  return queries;
}

export function createRetrieveNode(
  store: FoodStore
) {
  return async (
    state: typeof AppState.State
  ) => {
    const queries = buildQueries(state);
    const ingredientHints = state.extraction?.foods?.flatMap((food: any) => food.visible_ingredients ?? []) ?? [];
    const matches = findMatches(store, queries, 8, ingredientHints);

    return {
      retrievedRows: matches.map((match) => ({
        ...match,
        row: {
          ...match.row,
          source_file: match.source_file
        }
      }))
    };
  };
}
