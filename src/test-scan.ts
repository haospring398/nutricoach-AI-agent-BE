import "dotenv/config";
import { existsSync } from "node:fs";
import path from "node:path";
import { buildFoodStore } from "./services/foodStore.ts";
import { buildGraph } from "./graph/workflow.ts";

type Args = {
  image?: string;
  question?: string;
  json?: boolean;
};

function parseArgs(argv: string[]): Args {
  const args: Args = {};
  for (let i = 0; i < argv.length; i++) {
    const current = argv[i];
    const next = argv[i + 1];

    if (current === "--image" && next) {
      args.image = next;
      i++;
    } else if (current === "--question" && next) {
      args.question = next;
      i++;
    } else if (current === "--json") {
      args.json = true;
    }
  }
  return args;
}

const args = parseArgs(process.argv.slice(2));
const imagePath = args.image ? path.resolve(args.image) : path.resolve("./sample.jpg");

if (!existsSync(imagePath)) {
  console.error(`Image not found: ${imagePath}`);
  console.error(`Run with: npm run dev -- --image ./your-image.jpg`);
  process.exit(1);
}

if (!process.env.GOOGLE_API_KEY) {
  console.error("Missing GOOGLE_API_KEY in environment.");
  process.exit(1);
}

const store = buildFoodStore("./dataset");
const graph = buildGraph(store);

const result = await graph.invoke({
  imagePath,
  question: args.question ?? "Identify the food in the image and estimate its nutrition."
});

if (args.json) {
  console.log(JSON.stringify(result, null, 2));
} else {
  console.log("\n=== FINAL ANSWER ===\n");
  console.log(result.finalAnswer ?? "No answer generated.");
  console.log("\n=== EXTRACTED FOOD ===\n");
  console.log(JSON.stringify(result.extraction, null, 2));
  console.log("\n=== MATCHED ROWS ===\n");
  console.log(JSON.stringify(result.retrievedRows, null, 2));
}
