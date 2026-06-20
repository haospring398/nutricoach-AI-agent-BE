import { saveUserInfo, savePlan, loadUserInfo } from "./services/userStore.ts";

async function runDemo() {
  console.log("Demo: tạo và lưu thông tin người dùng, sau đó tạo kế hoạch mẫu.");

  const user = {
    id: "usr_01HXYZABC123",
    email: "nguyenvana@gmail.com",
    fullName: "Nguyễn Văn A",
    avatarUrl: "https://cdn.nutricoach.vn/avatars/usr_01HXYZABC123.jpg",
    phone: "+84901234567",
    role: "USER",
    tier: "PRO",
    emailVerified: true,
    onboardingCompleted: true,
    sex: "male",
    age: 28,
    height_cm: 175,
    weight_kg: 72.5,
    activity_level: "MODERATE",
    goal: "LOSE_WEIGHT"
  };

  console.log("User input (simulated):", user);
  const saved = await saveUserInfo(user.id, user as any);
  console.log("Saved user file:", `dataset/users/${user.id}.json`);

  const plan = {
    summary: `Kế hoạch 7 ngày cho ${user.fullName} (mục tiêu: giảm cân)`,
    calories_target: saved.metrics.dailyCalorieTarget,
    daily_meals: Array.from({ length: 7 }).map((_, i) => ({
      day: i + 1,
      meals: [
        { name: "Bữa sáng", items: ["Yến mạch, trứng luộc"], calories: Math.round(saved.metrics.dailyCalorieTarget * 0.25) },
        { name: "Bữa trưa", items: ["Cơm gạo lứt, ức gà, rau xanh"], calories: Math.round(saved.metrics.dailyCalorieTarget * 0.35) },
        { name: "Bữa tối", items: ["Salad rau xanh, cá nướng"], calories: Math.round(saved.metrics.dailyCalorieTarget * 0.25) }
      ],
      calories_estimate: Math.round(saved.metrics.dailyCalorieTarget * 0.85)
    })),
    exercise_plan: Array.from({ length: 7 }).map((_, i) => ({
      day: i + 1,
      session: i % 2 === 0 ? "Cardio 30 phút" : "Strength 30 phút",
      notes: i === 0 ? "Khởi động nhẹ" : "Giữ kỹ thuật và nhịp thở đều"
    }))
  };

  await savePlan(user.id, plan);
  console.log("Saved plan file:", `dataset/users/${user.id}.plan.json`);

  const loaded = await loadUserInfo(user.id);
  console.log("Loaded user:", loaded);

  console.log("Demo completed. You can inspect dataset/users/ for JSON files.");
}

runDemo().catch((e) => {
  console.error(e);
  process.exit(1);
});
