import "dotenv/config";

import { buildFoodStore } from "./services/foodStore.ts";
import { buildGraph } from "./graph/workflow.ts";

async function runTest() {
  const graph = buildGraph(
    buildFoodStore("./dataset")
  );

  const result = await graph.invoke({
    imagePath: "",
    question: "Tạo cho tôi kế hoạch tập luyện tăng cơ",
    userInfo: {
      id: "test-user",
      fullName: "Nguyễn Văn A",
      email: "nguyenvana@example.com",
      metrics: {
        gender: "MALE",
        dateOfBirth: "2003-05-18",
        heightCm: 175,
        weightKg: 72,
        activityLevel: "MODERATE",
        goal: "GAIN_MUSCLE",
        targetWeightKg: 80,

        // Calculated metrics
        bmr: 1702,
        tdee: 2638,
        dailyCalorieTarget: 2900
      }
    }
  });

  console.dir(result, {
    depth: null,
    colors: true,
  });
}

runTest().catch(console.error);