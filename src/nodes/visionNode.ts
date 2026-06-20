import { readFileSync } from "node:fs";
import { HumanMessage } from "@langchain/core/messages";
import { visionModel } from "../config/model.ts";
import { FoodExtractionSchema } from "../schemas/foodExtraction.ts";
import { AppState } from "../graph/state.ts";

const structuredVisionModel = visionModel.withStructuredOutput(FoodExtractionSchema);

function toBase64FromPath(imagePath: string): string {
  return readFileSync(imagePath).toString("base64");
}

export const visionNode = async (
  state: typeof AppState.State
) => {
  const imageBase64 = state.imageBase64 ?? toBase64FromPath(state.imagePath);

  const prompt = `
Bạn là một hệ thống phân tích hình ảnh món ăn.

Hãy trích xuất thông tin có cấu trúc về món ăn từ hình ảnh.

Tập trung vào các nội dung sau:
- Tên món ăn
- Tên món bằng tiếng Việt (nếu có thể)
- Nhóm hoặc loại món ăn có khả năng thuộc về
- Các nguyên liệu có thể quan sát được
- Ước lượng khẩu phần ăn
- Văn bản nhìn thấy trên bao bì hoặc nhãn sản phẩm

Hãy phân tích một cách cẩn trọng và bảo thủ. Nếu không chắc chắn, hãy giảm mức độ tin cậy của kết quả thay vì suy đoán.
`;

  const result = await structuredVisionModel.invoke([
    new HumanMessage({
      content: [
        { type: "text", text: prompt },
        {
          type: "image_url",
          image_url: {
            url: `data:image/jpeg;base64,${imageBase64}`
          }
        }
      ]
    })
  ]);

  return {
    imageBase64,
    extraction: result
  };
};
