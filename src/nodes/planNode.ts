import { AppState } from "../graph/state.ts";
import { savePlan } from "../services/userStore.ts";
import { generatePlanForUser } from "../services/planGenerator.ts";

export const planNode = async (state: typeof AppState.State) => {
  const userInfo = state.userInfo as any;

  if (!userInfo?.id) {
    return {};
  }

  const plan = await generatePlanForUser(userInfo);

  try {
    await savePlan(userInfo.id, plan);
  } catch (err) {
    console.error("Failed to save plan:", err);
  }

  return {
    plan,
    finalAnswer: JSON.stringify(
      {
        success: true,
        data: plan,
      },
      null,
      2
    ),
  };
};
