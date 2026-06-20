// src/graph/workflow.ts

import { END, START, StateGraph } from "@langchain/langgraph";
import { AppState } from "./state.ts";

import { visionNode } from "../nodes/visionNode.ts";
import { createRetrieveNode } from "../nodes/retrieveNode.ts";
import { userNode } from "../nodes/userNode.ts";
import { planNode } from "../nodes/planNode.ts";
import { answerNode } from "../nodes/answerNode.ts";

import type { FoodStore } from "../services/foodStore.ts";

/**
 * Route from START.
 * If an image is provided, perform image understanding first.
 * Otherwise, go directly to user processing.
 */
function routeFromStart(state: typeof AppState.State) {
  return state.imagePath ? "vision" : "user";
}

/**
 * Route after user information has been loaded.
 * If the user is asking for a workout/diet plan,
 * generate a plan first; otherwise answer directly.
 */
function routeAfterUser(state: typeof AppState.State) {
  const q = (state.question ?? "").toLowerCase();

  const wantsPlan =
    /kế hoạch|plan|lịch tập|workout|exercise|diet|meal|thực đơn|giảm cân|tăng cân|lên cân/.test(
      q
    );

  return wantsPlan ? "planNode" : "answer";
}

export function buildGraph(store: FoodStore) {
  const retrieveNode = createRetrieveNode(store);

  return new StateGraph(AppState)
    .addNode("vision", visionNode)
    .addNode("retrieve", retrieveNode)
    .addNode("user", userNode)
    .addNode("planNode", planNode)
    .addNode("answer", answerNode)

    // START
    .addConditionalEdges(START, routeFromStart, {
      vision: "vision",
      user: "user",
    })

    // Image pipeline
    .addEdge("vision", "retrieve")
    .addEdge("retrieve", "user")

    // User pipeline
    .addConditionalEdges("user", routeAfterUser, {
      planNode: "planNode",
      answer: "answer",
    })

    // Plan -> Answer
    .addEdge("planNode", "answer")

    // Finish
    .addEdge("answer", END)

    .compile();
}