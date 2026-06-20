import { HumanMessage } from "@langchain/core/messages";
import { answerModel } from "../config/model.ts";
import { AppState } from "../graph/state.ts";

function stringifyTopRows(rows: any[]): string {
  return rows
    .slice(0, 6)
    .map((item, index) => {
      const row = item.row ?? {};
      return [
        `Match ${index + 1}`,
        `Source: ${item.source_file}`,
        `Score: ${item.score}`,
        `Reason: ${item.match_reason}`,
        `ID: ${row.ID ?? ""}`,
        `Description: ${row.Description ?? ""}`,
        `Description_VN: ${row.Description_VN ?? ""}`,
        `Category: ${row.Category ?? ""}`,
        `Calories: ${row.Calories ?? ""}`,
        `Protein: ${row.Protein ?? ""}`,
        `TotalFat: ${row.TotalFat ?? ""}`,
        `Carbohydrate: ${row.Carbohydrate ?? ""}`,
        `Sugar: ${row.Sugar ?? ""}`,
        `Water: ${row.Water ?? ""}`
      ].join("\n");
    })
    .join("\n\n");
}

export const answerNode = async (
  state: typeof AppState.State
) => {
  const extraction = state.extraction ?? { foods: [] };
  const topRows = state.retrievedRows ?? [];

  const prompt = `
Bạn là một trợ lý dinh dưỡng bằng tiếng Việt.

CHỈ sử dụng thông tin trích xuất từ ảnh và các dòng dữ liệu CSV được cung cấp bên dưới.
Luôn trả lời bằng tiếng Việt.
Nếu trong ảnh có thể nhận diện rõ món ăn, hãy trả lời dựa trên kết quả khớp tốt nhất.
Nếu dữ liệu CSV không có kết quả khớp chính xác hoặc mức độ khớp thấp, hãy suy luận món ăn có khả năng cao nhất dựa trên các nguyên liệu nhìn thấy trong ảnh và nêu rõ rằng đây chỉ là ước lượng.

Câu hỏi của người dùng:
${state.question}

Thông tin trích xuất từ ảnh:
${JSON.stringify(extraction, null, 2)}

Các dòng dữ liệu CSV khớp nhất:
${stringifyTopRows(topRows)}

Hãy trả lời ngắn gọn nhưng hữu ích, bao gồm:
1. Món ăn được nhận diện
2. Mục trong CSV khớp nhất
3. Các giá trị dinh dưỡng quan trọng
4. Ghi chú ngắn về mức độ tin cậy hoặc sự không khớp (nếu có)
`;

  const kcalPrompt = `Nếu các dòng CSV khớp không cung cấp thông tin calo đáng tin cậy, hãy ước lượng kcal bằng kiến thức dinh dưỡng của bạn cho món ăn hoặc món ăn được xác định. Hãy làm rõ rằng đây là một ước lượng và giải thích cơ sở một cách ngắn gọn.`;

  const response = await answerModel.invoke([
    new HumanMessage(prompt),
    new HumanMessage(kcalPrompt)
  ]);

  const content = response.content;
  const finalAnswer = typeof content === "string"
    ? content
    : Array.isArray(content)
      ? content.map((part: any) => typeof part === "string" ? part : part?.text ?? "").join("")
      : JSON.stringify(content);

  return { finalAnswer };
};
