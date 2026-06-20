import { AppState } from "../graph/state.ts";
import { saveUserInfo } from "../services/userStore.ts";

export const userNode = async (state: typeof AppState.State) => {
  const userInfo = state.userInfo as any;

  if (userInfo && userInfo.id) {
    try {
      const savedUser = await saveUserInfo(userInfo.id, userInfo);
      return {
        finalAnswer: JSON.stringify({ success: true, data: savedUser }, null, 2)
      };
    } catch (e) {
      return { finalAnswer: `Lỗi khi lưu thông tin người dùng.` };
    }
  }

  const q = state.question ?? "";
  const needsPlan = /kế hoạch|plan|ăn|tập|diet|exercise|lên cân|giảm cân|tăng cân/i.test(q);

  if (needsPlan) {
    // If userInfo is missing entirely, ask for full set
    if (!userInfo) {
      const ask = `Để tạo kế hoạch, vui lòng cung cấp: id, email, fullName, phone, giới tính (MALE/FEMALE), dateOfBirth hoặc age, height_cm, weight_kg, activity_level (SEDENTARY/LIGHT/MODERATE/ACTIVE/VERY_ACTIVE), và mục tiêu (LOSE_WEIGHT/MAINTAIN/GAIN_WEIGHT/GAIN_MUSCLE).`;
      return { finalAnswer: ask };
    }

    // If partial info provided, ask only for missing required fields
    const required = ["id", "email", "fullName", "phone", "sex", "height_cm", "weight_kg", "activity_level", "goal"];
    const missing = required.filter((k) => {
      const v = (userInfo as any)[k];
      return v === undefined || v === null || v === "";
    });
    // dateOfBirth or age is acceptable
    if (!userInfo.dateOfBirth && userInfo.age === undefined) {
      missing.push("dateOfBirth/age");
    }

    if (missing.length > 0) {
      const ask = `Thông tin chưa đầy đủ. Vui lòng cung cấp các trường sau: ${missing.join(", ")}.`;
      return { finalAnswer: ask };
    }
  }

  return {};
};
