import { z } from "zod";

const PlanMealItemSchema = z.object({
  name: z.string(),
  items: z.array(z.string()).default(() => []),
  calories: z.number().int()
});

const DailyMealSchema = z.object({
  day: z.number().int(),
  meals: z.array(PlanMealItemSchema).default(() => []),
  calories_estimate: z.number().int()
});

const ExerciseSchema = z.object({
  exercise_name: z.string(),   // dùng để search API

  display_name: z.string(),    // hiển thị cho user

  target_muscle: z.string(),

  sets: z.number().int(),

  reps: z.string(),

  rest_seconds: z.number().int(),

  notes: z.string().optional()
});

const ExerciseDaySchema = z.object({
  day: z.number().int(),

  session_name: z.string(),

  focus: z.string(),

  duration_minutes: z.number().int(),

  exercises: z.array(ExerciseSchema),

  notes: z.string().optional()
});

export const PlanSchema = z.object({
  summary: z.string(),
  calories_target: z.number().int(),
  daily_meals: z.array(DailyMealSchema),
  exercise_plan: z.array(ExerciseDaySchema)
});

export type Plan = z.infer<typeof PlanSchema>;
