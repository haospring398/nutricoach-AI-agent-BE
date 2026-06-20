import "dotenv/config";
import { ChatGoogle } from "@langchain/google";

export const visionModel = new ChatGoogle({
  model: process.env.GEMINI_MODEL ?? "gemini-2.5-flash",
  apiKey: process.env.GOOGLE_API_KEY,
  temperature: 0
});

export const answerModel = new ChatGoogle({
  model: process.env.GEMINI_MODEL ?? "gemini-2.5-flash",
  apiKey: process.env.GOOGLE_API_KEY,
  temperature: 0.2
});
