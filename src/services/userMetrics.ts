export type Gender = "MALE" | "FEMALE";
export type Goal = "LOSE_WEIGHT" | "MAINTAIN" | "GAIN_WEIGHT" | "GAIN_MUSCLE";
export type ActivityLevel = "SEDENTARY" | "LIGHT" | "MODERATE" | "ACTIVE" | "VERY_ACTIVE";

export type UserMetrics = {
  gender: Gender;
  dateOfBirth: string;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  goal: Goal;
  targetWeightKg: number;
  bmr: number;
  tdee: number;
  dailyCalorieTarget: number;
  macros: {
    proteinG: number;
    carbsG: number;
    fatG: number;
  };
};

export function normalizeGender(value?: string): Gender {
  const normalized = String(value ?? "").trim().toUpperCase();
  return normalized === "FEMALE" || normalized === "NỮ" || normalized === "N" ? "FEMALE" : "MALE";
}

export function normalizeGoal(value?: string): Goal {
  const normalized = String(value ?? "").trim().toUpperCase();
  if (normalized.includes("LOSE")) return "LOSE_WEIGHT";
  if (normalized.includes("GAIN_MUSCLE")) return "GAIN_MUSCLE";
  if (normalized.includes("GAIN")) return "GAIN_WEIGHT";
  return "MAINTAIN";
}

export function normalizeActivityLevel(value?: string): ActivityLevel {
  const normalized = String(value ?? "").trim().toUpperCase();
  if (normalized === "SEDENTARY") return "SEDENTARY";
  if (normalized === "LIGHT") return "LIGHT";
  if (normalized === "ACTIVE") return "ACTIVE";
  if (normalized === "VERY_ACTIVE") return "VERY_ACTIVE";
  return "MODERATE";
}

export function estimateDateOfBirth(age?: number, dateOfBirth?: string): string {
  if (dateOfBirth) return dateOfBirth;
  const now = new Date();
  const year = age ? now.getFullYear() - age : now.getFullYear() - 30;
  return `${year}-01-01`;
}

export function computeBMR(gender: Gender, weightKg: number, heightCm: number, age: number) {
  const kg = weightKg || 0;
  const cm = heightCm || 0;
  const years = age || 30;
  return Math.round(gender === "MALE"
    ? 10 * kg + 6.25 * cm - 5 * years + 5
    : 10 * kg + 6.25 * cm - 5 * years - 161);
}

export function activityMultiplier(activityLevel: ActivityLevel) {
  switch (activityLevel) {
    case "SEDENTARY": return 1.2;
    case "LIGHT": return 1.375;
    case "MODERATE": return 1.55;
    case "ACTIVE": return 1.725;
    case "VERY_ACTIVE": return 1.9;
    default: return 1.55;
  }
}

export function computeTDEE(bmr: number, activityLevel: ActivityLevel) {
  return Math.round(bmr * activityMultiplier(activityLevel));
}

export function computeDailyCalorieTarget(tdee: number, goal: Goal) {
  switch (goal) {
    case "LOSE_WEIGHT": return Math.max(1200, tdee - 500);
    case "GAIN_WEIGHT":
    case "GAIN_MUSCLE": return tdee + 300;
    case "MAINTAIN":
    default: return tdee;
  }
}

export function computeMacros(kcal: number) {
  const proteinG = Math.round((0.30 * kcal) / 4);
  const carbsG = Math.round((0.40 * kcal) / 4);
  const fatG = Math.round((0.30 * kcal) / 9);
  return { proteinG, carbsG, fatG };
}

export function buildMetrics(fields: {
  sex?: string;
  gender?: string;
  age?: number;
  dateOfBirth?: string;
  height_cm?: number;
  heightCm?: number;
  weight_kg?: number;
  weightKg?: number;
  activity_level?: string;
  activityLevel?: string;
  goal?: string;
  targetWeightKg?: number;
}): UserMetrics {
  const gender = normalizeGender(fields.gender ?? fields.sex);
  const dateOfBirth = estimateDateOfBirth(fields.age, fields.dateOfBirth);
  const heightCm = fields.heightCm ?? fields.height_cm ?? 170;
  const weightKg = fields.weightKg ?? fields.weight_kg ?? 70;
  const age = fields.age ?? Math.max(18, new Date().getFullYear() - Number(dateOfBirth.split("-")[0] || 1990));
  const activityLevel = normalizeActivityLevel(fields.activityLevel ?? fields.activity_level);
  const goal = normalizeGoal(fields.goal);
  const targetWeightKg = fields.targetWeightKg ?? weightKg;
  const bmr = computeBMR(gender, weightKg, heightCm, age);
  const tdee = computeTDEE(bmr, activityLevel);
  const dailyCalorieTarget = computeDailyCalorieTarget(tdee, goal);
  const macros = computeMacros(dailyCalorieTarget);

  return {
    gender,
    dateOfBirth,
    heightCm,
    weightKg,
    activityLevel,
    goal,
    targetWeightKg,
    bmr,
    tdee,
    dailyCalorieTarget,
    macros
  };
}
