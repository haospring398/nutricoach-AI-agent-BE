import "dotenv/config";
import assert from "node:assert/strict";
import { buildFoodStore } from "./services/foodStore.ts";
import { buildGraph } from "./graph/workflow.ts";

type ChatTurn = {
  question: string;
  expectPlan?: boolean;
  expectFinalAnswer?: boolean;
};

function isString(value: unknown): value is string {
  return typeof value === "string";
}

async function run() {
  const graph = buildGraph(buildFoodStore("./dataset"));

  const userInfo = {
    id: "chat-test-user",
    fullName: "Nguyễn Văn A",
    email: "nguyenvana@gmail.com",
    metrics: {
      goal: "MAINTAIN",
      dailyCalorieTarget: 2100,
    },
  };

  const turns: ChatTurn[] = [
    {
      question: "Chào bạn, bạn làm được gì?",
      expectPlan: false,
      expectFinalAnswer: true,
    },
    {
      question: "Tôi muốn ăn sáng nhẹ, bạn gợi ý giúp tôi?",
      expectPlan: false,
      expectFinalAnswer: true,
    },
    {
      question: "Tôi muốn một kế hoạch tập luyện 7 ngày để giảm mỡ.",
      expectPlan: true,
      expectFinalAnswer: true,
    },
    {
      question: "Cảm ơn, vậy bữa trưa hôm nay nên ăn gì?",
      expectPlan: false,
      expectFinalAnswer: true,
    },
  ];

  let previousAnswer = "";

  for (const [index, turn] of turns.entries()) {
    console.log(`\n========== TURN ${index + 1} ==========\n`);
    console.log("User:", turn.question);

    const result = await graph.invoke({
      imagePath: "",
      question: turn.question,
      userInfo,
    } as any);

    console.log("Agent output:");
    console.dir(result, { depth: null, colors: true });

    if (turn.expectFinalAnswer) {
      assert.ok(
        isString(result.finalAnswer) && result.finalAnswer.length > 0,
        `Turn ${index + 1}: expected finalAnswer to exist`
      );
    }

    if (turn.expectPlan) {
      assert.ok(
        result.plan && typeof result.plan === "object",
        `Turn ${index + 1}: expected plan to exist`
      );
    }

    if (!turn.expectPlan) {
      assert.ok(
        !result.plan,
        `Turn ${index + 1}: expected no plan`
      );
    }

    if (previousAnswer) {
      assert.ok(
        isString(result.finalAnswer),
        `Turn ${index + 1}: finalAnswer should be a string`
      );
    }

    previousAnswer = result.finalAnswer ?? "";
  }

  console.log("\nChat workflow test completed successfully.");
}

run().catch((err) => {
  console.error("Chat workflow test failed:", err);
  process.exit(1);
});
