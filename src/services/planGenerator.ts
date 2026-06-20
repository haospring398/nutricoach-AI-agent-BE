import type { UserMetrics } from "./userMetrics.ts";
import { answerModel } from "../config/model.ts";
import { HumanMessage } from "@langchain/core/messages";
import { PlanSchema } from "../schemas/plan.ts";
import { searchExercises } from "./searchExercises.ts";

export type UserPlan = {
  summary: string;
  calories_target: number;
  daily_meals: Array<{
    day: number;
    meals: Array<{ name: string; items: string[]; calories: number }>;
    calories_estimate: number;
  }>;
  exercise_plan: Array<{ day: number; session_name: string; notes: string }>;
};

export async function generatePlanForUser(user: { fullName: string; metrics?: UserMetrics }) {
  const metrics = user.metrics ?? ({} as UserMetrics);
  const dailyCalorieTarget = metrics.dailyCalorieTarget ?? 2000;
  const goal = metrics.goal ?? "MAINTAIN";

  const prompt = `
    Bạn là một huấn luyện viên thể hình và chuyên gia dinh dưỡng chuyên nghiệp.

    Thông tin người dùng:
    ${JSON.stringify(user, null, 2)}

    Mục tiêu:
    - Goal: ${goal}
    - Calories target: ${dailyCalorieTarget} kcal/ngày

    Yêu cầu:

    1. Tạo kế hoạch luyện tập trong 7 ngày.

    2. Mỗi ngày tập phải có:
    - tên buổi tập (session_name)
    - nhóm cơ chính (focus)
    - thời lượng (duration_minutes)
    - danh sách bài tập (exercises)

    3. Với mỗi bài tập trong exercises phải bao gồm:

    - exercise_name
    - display_name
    - target_muscle
    - sets
    - reps
    - rest_seconds
    - notes (nếu cần)

    4. Quy tắc cho exercise_name:

    - Đây là khóa sẽ được dùng để truy vấn Exercise Database API.
    - Phải là tên TIẾNG ANH chuẩn của MỘT bài tập duy nhất.
    - Không được dịch sang tiếng Việt.
    - Không được thêm mô tả.
    - Không được dùng dấu ngoặc.
    - Không được viết nhiều bài tập trong cùng một chuỗi.
    - Không được dùng các từ "hoặc", "/", "and", "&", "," để kết hợp nhiều bài tập.

    Ví dụ hợp lệ:

    exercise_name:
    Bench Press
    Barbell Squat
    Deadlift
    Leg Press
    Lat Pulldown
    Push Up
    Cycling
    Running
    Plank

    Ví dụ không hợp lệ:

    Bench Press (Đẩy ngực)
    Swimming (Bơi lội)
    Swimming hoặc Cycling
    Bench Press / Incline Bench Press
    Push-up hoặc Dumbbell Press

    5. Quy tắc cho display_name:

    - Đây là tên hiển thị cho người dùng.
    - Có thể viết bằng tiếng Việt hoặc song ngữ.
    - Có thể mô tả dễ hiểu.

    Ví dụ:

    exercise_name: Bench Press
    display_name: Đẩy ngực với thanh tạ (Bench Press)

    exercise_name: Romanian Deadlift
    display_name: Romanian Deadlift (Deadlift chân thẳng)

    exercise_name: Cycling
    display_name: Đạp xe

    6. Ưu tiên sử dụng các bài tập phổ biến có trong ExerciseDB để có thể tìm kiếm thành công bằng exercise_name.

    7. Mỗi ngày nên gồm 3–5 bữa, ví dụ:
    - Bữa sáng
    - Bữa trưa
    - Bữa tối
    - Bữa phụ (nếu cần)

    8. Mỗi bữa ăn phải bao gồm:
    - tên bữa (name)
    - danh sách món ăn hoặc thực phẩm (items)
    - lượng calo ước tính của bữa (calories)

    9. Thực đơn nên:
    - phù hợp với mục tiêu của người dùng
    - đa dạng giữa các ngày
    - ưu tiên các thực phẩm phổ biến, dễ tìm
    - cân bằng giữa protein, carbohydrate và chất béo
    - hạn chế lặp lại cùng một món quá nhiều lần trong tuần

    10. Tổng calories_estimate của mỗi ngày phải xấp xỉ Calories target.

    11. Trường summary cần tóm tắt ngắn gọn:
    - mục tiêu luyện tập
    - chiến lược dinh dưỡng
    - tổng quan kế hoạch trong tuần

    12. Chỉ trả về dữ liệu đúng với schema được cung cấp.

    13. Không để bất kỳ mảng nào rỗng:
    - daily_meals phải có đúng 7 phần tử (day = 1..7).
    - exercise_plan phải có đúng 7 phần tử (day = 1..7).

    14. Các trường calories và calories_estimate phải là số nguyên (không phải chuỗi).
  `;

  try {
    const structuredModel = answerModel.withStructuredOutput(PlanSchema);
    const plan = await structuredModel.invoke([
      new HumanMessage(prompt)
    ]);
    const result = {
    ...plan,
    exercise_plan: await Promise.all(
        plan.exercise_plan.map(async (day) => ({
          ...day,
          exercises: await Promise.all(
            day.exercises.map(async (exercise) => {
              const apiResult = await searchExercises(exercise.exercise_name);

              return {
                ...exercise,
                apiResult, // thêm dữ liệu thật từ API vào đây
              };
            })
          ),
        }))
      ),
    };
    // The structured model should return a validated object matching PlanSchema
    return result as any;
  } catch (e) {
    // Fallback to a simple deterministic generator if model fails
    console.error("Plan generation failed, using fallback:", e);

    const summary = `Kế hoạch 7 ngày cho ${user.fullName} - mục tiêu ${goal
      .replace("_", " ")
      .toLowerCase()}`;

    const baseCalories = dailyCalorieTarget;

    const dailyMeals = Array.from({ length: 7 }, (_, i) => ({
      day: i + 1,
      meals: [
        {
          name: "Bữa sáng",
          items: ["Yến mạch", "Trứng luộc", "Chuối"],
          calories: Math.round(baseCalories * 0.25),
        },
        {
          name: "Bữa trưa",
          items: ["Cơm gạo lứt", "Ức gà", "Rau xanh"],
          calories: Math.round(baseCalories * 0.4),
        },
        {
          name: "Bữa tối",
          items: ["Cá nướng", "Khoai lang", "Salad"],
          calories: Math.round(baseCalories * 0.3),
        },
      ],
      calories_estimate: Math.round(baseCalories * 0.95),
    }));

    const fallbackExercises = [
      {
        session_name: "Upper Body",
        focus: "Ngực, Vai, Tay sau",
        duration_minutes: 60,
        exercises: [
          {
            exercise_name: "Bench Press",
            display_name: "Barbell Bench Press",
            target_muscle: "Chest",
            sets: 4,
            reps: "8-10",
            rest_seconds: 90,
          },
          {
            exercise_name: "Shoulder Press",
            display_name: "Shoulder Press",
            target_muscle: "Shoulders",
            sets: 3,
            reps: "10-12",
            rest_seconds: 60,
          },
        ],
      },
      {
        session_name: "Lower Body",
        focus: "Đùi, Mông",
        duration_minutes: 60,
        exercises: [
          {
            exercise_name: "Squat",
            display_name: "Barbell Squat",
            target_muscle: "Legs",
            sets: 4,
            reps: "8-10",
            rest_seconds: 90,
          },
          {
            exercise_name: "Leg Press",
            display_name: "Leg Press",
            target_muscle: "Legs",
            sets: 3,
            reps: "10-12",
            rest_seconds: 60,
          },
        ],
      },
      {
        session_name: "Cardio",
        focus: "Tim mạch",
        duration_minutes: 45,
        exercises: [
          {
            exercise_name: "Running",
            display_name: "Chạy bộ",
            target_muscle: "Cardio",
            sets: 1,
            reps: "45 phút",
            rest_seconds: 0,
          },
        ],
      },
    ];

    const exercisePlan = await Promise.all(
      Array.from({ length: 7 }, async (_, i) => {
        if (i === 6) {
          return {
            day: 7,
            session_name: "Recovery",
            focus: "Nghỉ ngơi",
            duration_minutes: 30,
            exercises: [],
            notes: "Đi bộ nhẹ hoặc giãn cơ.",
          };
        }

        const template = fallbackExercises[i % fallbackExercises.length];

        const exercises = await Promise.all(
          template.exercises.map(async (exercise) => {
            let apiResult = null;

            try {
              apiResult = await searchExercises(exercise.exercise_name);
            } catch {
              apiResult = null;
            }

            return {
              ...exercise,
              apiResult,
            };
          })
        );

        return {
          day: i + 1,
          session_name: template.session_name,
          focus: template.focus,
          duration_minutes: template.duration_minutes,
          exercises,
          notes: "",
        };
      })
    );

    return PlanSchema.parse({
      summary,
      calories_target: baseCalories,
      daily_meals: dailyMeals,
      exercise_plan: exercisePlan,
    });
  }
}
