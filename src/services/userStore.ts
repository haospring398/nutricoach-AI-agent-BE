import fs from "fs/promises";
import path from "path";
import { buildMetrics, UserMetrics } from "./userMetrics.ts";

const DATA_DIR = path.join(process.cwd(), "dataset", "users");

export type SubscriptionInfo = {
  status: string;
  plan: string;
  startedAt: string;
  expiresAt: string;
  autoRenew: boolean;
};

export type UserInfoInput = {
  id: string;
  email?: string;
  fullName?: string;
  avatarUrl?: string;
  phone?: string;
  role?: string;
  tier?: string;
  emailVerified?: boolean;
  onboardingCompleted?: boolean;
  metrics?: UserMetrics;
  subscription?: SubscriptionInfo;
  createdAt?: string;
  sex?: string;
  gender?: string;
  age?: number;
  dateOfBirth?: string;
  height_cm?: number;
  weight_kg?: number;
  activity_level?: string;
  goal?: string;
  targetWeightKg?: number;
};

export type UserInfo = {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string;
  phone: string;
  role: string;
  tier: string;
  emailVerified: boolean;
  onboardingCompleted: boolean;
  metrics: UserMetrics;
  subscription: SubscriptionInfo;
  createdAt: string;
};

export async function ensureDataDir() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch (e) {
    // ignore
  }
}

export async function saveUserInfo(id: string, info: UserInfoInput) {
  await ensureDataDir();
  const now = new Date();
  const createdAt = info.createdAt ?? now.toISOString();
  const subscription = info.subscription ?? {
    status: "ACTIVE",
    plan: "PRO_YEARLY",
    startedAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000).toISOString(),
    autoRenew: false
  };
  const data: UserInfo = {
    id,
    email: info.email ?? `${id}@nutricoach.vn`,
    fullName: info.fullName ?? info.email ?? id,
    avatarUrl: info.avatarUrl ?? `https://cdn.nutricoach.vn/avatars/${id}.jpg`,
    phone: info.phone ?? "+84900000000",
    role: info.role ?? "USER",
    tier: info.tier ?? "PRO",
    emailVerified: info.emailVerified ?? true,
    onboardingCompleted: info.onboardingCompleted ?? true,
    metrics: info.metrics ?? buildMetrics(info),
    subscription,
    createdAt
  };

  const file = path.join(DATA_DIR, `${id}.json`);
  await fs.writeFile(file, JSON.stringify(data, null, 2), "utf8");
  return data;
}

export async function loadUserInfo(id: string): Promise<UserInfo | null> {
  const file = path.join(DATA_DIR, `${id}.json`);
  try {
    const raw = await fs.readFile(file, "utf8");
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

export async function savePlan(id: string, plan: any) {
  await ensureDataDir();
  const file = path.join(DATA_DIR, `${id}.plan.json`);
  await fs.writeFile(file, JSON.stringify(plan, null, 2), "utf8");
  return plan;
}

export async function loadPlan(id: string) {
  const file = path.join(DATA_DIR, `${id}.plan.json`);
  try {
    const raw = await fs.readFile(file, "utf8");
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}
