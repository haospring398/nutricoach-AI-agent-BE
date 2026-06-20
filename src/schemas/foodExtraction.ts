import { z } from "zod";

export const FoodItemSchema = z.object({
  english_name: z.string().describe("English or translated food name."),
  vietnamese_name: z.string().optional().describe("Vietnamese name if known."),
  category: z.string().optional().describe("Estimated category from the image."),
  confidence: z.number().min(0).max(1).describe("Confidence from 0 to 1."),
  visible_ingredients: z.array(z.string()).default(() => []).describe("Ingredients visibly present in the image."),
  estimated_portion: z.string().optional().describe("Rough portion estimate."),
  detected_text: z.array(z.string()).default(() => []).describe("Any text visible in the image.")
});

export const FoodExtractionSchema = z.object({
  foods: z.array(FoodItemSchema).default(() => []),
  image_summary: z.string().optional(),
  likely_dataset: z.enum(["food", "dish", "both"]).optional()
});

export type FoodExtraction = z.infer<typeof FoodExtractionSchema>;

export const MatchedRowSchema = z.object({
  source_file: z.string(),
  score: z.number(),
  match_reason: z.string(),
  row: z.record(z.any())
});

export type MatchedRow = z.infer<typeof MatchedRowSchema>;
