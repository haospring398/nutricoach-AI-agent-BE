import { StateSchema } from "@langchain/langgraph";
import { z } from "zod";
import { FoodExtractionSchema } from "../schemas/foodExtraction.ts";

export const AppState = new StateSchema({
  imagePath: z.string(),
  imageBase64: z.string().optional(),
  question: z.string().default("Identify the food and estimate its nutrition."),
  extraction: FoodExtractionSchema.optional(),
  retrievedRows: z.array(z.record(z.string(), z.any())).default(() => []),
  finalAnswer: z.string().optional(),
  userInfo: z.record(z.string(), z.any()).optional(),
  plan: z.record(z.string(), z.any()).optional()
});

export type AppStateType = typeof AppState;
