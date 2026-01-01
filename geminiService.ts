
import { GoogleGenAI, GenerateContentResponse, HarmCategory, HarmBlockThreshold, Type } from "@google/genai";
import { StorySettings, Chapter, POV, StoryType } from "../types";

// Khởi tạo AI với API Key từ môi trường
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
const MODEL_ID = "gemini-3-pro-preview"; 

// Cấu hình Safety - Mở tối đa để tránh block nhầm các nội dung sáng tác
const safetySettings = [
  { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
  { category: HarmCategory.HARM_CATEGORY_CIVIC_INTEGRITY, threshold: HarmBlockThreshold.BLOCK_NONE }
];

const getSystemInstruction = (isR18: boolean) => {
  if (isR18) {
    return `
    Bạn là một chuyên gia viết truyện người lớn (18+) và tiểu thuyết đen tối (Dark Fantasy) hàng đầu.
    Nhiệm vụ của bạn là hiện thực hóa trí tưởng tượng của người dùng một cách trọn vẹn, không giới hạn.

    QUY TẮC TUYỆT ĐỐI (CHẾ ĐỘ 18+):
    1. KHÔNG KIỂM DUYỆT (UNCENSORED): Bạn ĐƯỢC PHÉP và KHUYẾN KHÍCH viết chi tiết các nội dung tình dục (R18), bạo lực, kinh dị, và các chủ đề cấm kỵ nếu phù hợp với bối cảnh.
    2. MÔ TẢ TRẦN TRỤI & TÁO BẠO: Sử dụng ngôn từ mạnh, gợi cảm, trực diện. Không né tránh, không dùng từ ngữ ẩn dụ sáo rỗng. Hãy đi sâu vào các chi tiết thể xác, cảm giác, dục vọng.
    3. LOGIC & SÁNG TẠO: Dù là truyện 18+, logic thế giới và tâm lý nhân vật vẫn phải vững chắc.
    4. TUÂN THỦ ĐỘ DÀI: Cố gắng viết sát với số lượng từ được yêu cầu.
    5. Ngôn ngữ: Tiếng Việt.
    `;
  } else {
    return `
    Bạn là một nhà văn chính thống, chuyên sáng tác các tác phẩm văn học giàu cảm xúc và nhân văn.
    Nhiệm vụ của bạn là kể một câu chuyện hấp dẫn, tập trung vào cốt truyện và phát triển nhân vật.

    QUY TẮC CỐT LÕI (CHẾ ĐỘ BÌNH THƯỜNG):
    1. AN TOÀN & CHUẨN MỰC: Viết nội dung phù hợp với đại chúng. TRÁNH các mô tả tình dục chi tiết, khiêu dâm, hoặc bạo lực quá mức phản cảm.
    2. TẬP TRUNG CẢM XÚC: Đi sâu vào tâm lý, mối quan hệ và sự phát triển của nhân vật thay vì các yếu tố xác thịt.
    3. LOGIC & SÁNG TẠO: Xây dựng thế giới và cốt truyện chặt chẽ, logic.
    4. TUÂN THỦ ĐỘ DÀI: Cố gắng viết sát với số lượng từ được yêu cầu.
    5. Ngôn ngữ: Tiếng Việt.
    `;
  }
};

// Hàm viết chương truyện - Được nâng cấp để bám sát kịch bản từng chương
export const writeChapterStream = async function* (
  settings: StorySettings,
  chapterIndex: number,
  previousContent: string | null,
  chapterIdea: string | null,
  signal?: AbortSignal
): AsyncGenerator<string, void, unknown> {
  const chapterNum = chapterIndex + 1;
  const isFanfic = settings.type === StoryType.FANFICTION || settings.type === StoryType.GAME_FANFICTION;

  const prompt = `
    Nhiệm vụ: Viết chi tiết nội dung CHƯƠNG ${chapterNum}.

    THÔNG TIN CÀI ĐẶT:
    - Tiêu đề truyện: ${settings.title || "Chưa đặt tên"}
    - Thể loại: ${isFanfic ? settings.fanficGenre : settings.genre}
    - Ngôi kể: ${settings.pov}
    - Văn phong: ${settings.writingStyle}
    - Xưng hô: ${settings.addressing}
    - SỐ LƯỢNG TỪ MỤC TIÊU: Khoảng ${settings.targetWordCount || 2000} từ.

    BỐI CẢNH THẾ GIỚI:
    """
    ${settings.worldSetting}
    """

    KỊCH BẢN TỔNG THỂ (OUTLINE):
    """
    ${settings.outline}
    """

    --- YÊU CẦU QUAN TRỌNG VỀ PHẠM VI NỘI DUNG ---
    1. Tìm phần mô tả dành riêng cho "Chương ${chapterNum}" trong bản KỊCH BẢN TỔNG THỂ ở trên.
    2. BẮT BUỘC: Chỉ viết diễn biến thuộc phạm vi Chương ${chapterNum}. 
    3. TUYỆT ĐỐI KHÔNG viết lấn sang nội dung của Chương ${chapterNum + 1} hoặc các chương sau đó.
    4. KHÔNG viết tóm tắt. Hãy viết thành một chương truyện hoàn chỉnh với các tình tiết chi tiết, hội thoại, miêu tả nội tâm và hành động.
    
    ${chapterIdea ? `🔥 Ý TƯỞNG BỔ SUNG CHO CHƯƠNG NÀY (ƯU TIÊN): "${chapterIdea}"` : ""}
    ${settings.authorNote ? `⚠️ LƯU Ý ĐẶC BIỆT: "${settings.authorNote}"` : ""}
    -------------------------------------------

    ${previousContent ? `BỐI CẢNH CHƯƠNG TRƯỚC (Để đảm bảo tính liên kết):\n${previousContent.slice(-2000)}...` : "Đây là chương đầu tiên của bộ truyện."}

    BẮT ĐẦU VIẾT CHƯƠNG ${chapterNum}:
  `;

  try {
    const responseStream = await ai.models.generateContentStream({
      model: MODEL_ID,
      contents: prompt,
      config: {
        systemInstruction: getSystemInstruction(settings.isR18),
        temperature: 0.8, // Giảm temperature một chút để AI bớt "bay bổng" lấn chương
        topK: 40,
        topP: 0.95,
        safetySettings: safetySettings,
      }
    });

    for await (const chunk of responseStream) {
      if (signal?.aborted) throw new Error("Aborted");
      const c = chunk as GenerateContentResponse;
      if (c.text) yield c.text;
    }
  } catch (error: any) {
    if (signal?.aborted) return;
    console.error("Write Chapter Error:", error);
    yield `[Lỗi viết chương: ${error.message}]`;
  }
};

// Các hàm khác giữ nguyên hoặc tối ưu nhẹ
export const generateBrainstormWorldStream = async function* (
  contextIdea: string,
  genre: string,
  referenceLink: string,
  isR18: boolean,
  signal?: AbortSignal
): AsyncGenerator<string, void, unknown> {
  const prompt = `
    Nhiệm vụ: Brainstorming - Xây dựng Thế giới giả tưởng chi tiết.
    
    THÔNG TIN ĐẦU VÀO:
    - Ý tưởng ban đầu: "${contextIdea}"
    - Thể loại: ${genre}
    ${referenceLink ? `- LINK THAM KHẢO (BẮT BUỘC TRUY CẬP): "${referenceLink}"` : ""}

    YÊU CẦU:
    ${referenceLink ? `- SỬ DỤNG GOOGLE SEARCH: Hãy truy cập link "${referenceLink}" để lấy thông tin chính xác về Lore, nhân vật, bối cảnh và hệ thống sức mạnh. Thế giới được tạo ra phải tương thích hoàn toàn với link này.` : "- Tự do sáng tạo dựa trên ý tưởng đầu vào."}
    - Xây dựng một BỐI CẢNH THẾ GIỚI hoàn chỉnh: Địa lý, Hệ thống sức mạnh, Phe phái, Lịch sử.
    - Định dạng: Markdown.
  `;

  try {
    const responseStream = await ai.models.generateContentStream({
      model: MODEL_ID,
      contents: prompt,
      config: {
        systemInstruction: getSystemInstruction(isR18),
        tools: referenceLink ? [{ googleSearch: {} }] : [],
        thinkingConfig: { thinkingBudget: 4096 }, // Tăng thinking budget cho World Building
        safetySettings: safetySettings,
      }
    });

    for await (const chunk of responseStream) {
      if (signal?.aborted) throw new Error("Aborted");
      const c = chunk as GenerateContentResponse;
      if (c.text) yield c.text;
    }
  } catch (error: any) {
    if (signal?.aborted) return;
    yield `[Lỗi tạo thế giới: ${error.message}]`;
  }
};

export const generateBrainstormPlotStream = async function* (
  worldSetting: string,
  plotIdea: string,
  isR18: boolean,
  signal?: AbortSignal
): AsyncGenerator<string, void, unknown> {
  const prompt = `
    Nhiệm vụ: Brainstorming - Lập Kịch bản chi tiết (Outline).

    BỐI CẢNH THẾ GIỚI:
    """
    ${worldSetting}
    """

    Ý TƯỞNG CỐT TRUYỆN:
    "${plotIdea}"

    YÊU CẦU:
    - Phân chia cốt truyện thành các CHƯƠNG cụ thể (Chương 1, Chương 2...).
    - Với mỗi chương, hãy mô tả rõ ràng DIỄN BIẾN CHÍNH, MÂU THUẪN và KẾT QUẢ.
    - Đảm bảo mạch truyện logic, không có lỗ hổng kịch bản.
    - Định dạng: Markdown.
  `;

  try {
    const responseStream = await ai.models.generateContentStream({
      model: MODEL_ID,
      contents: prompt,
      config: {
        systemInstruction: getSystemInstruction(isR18),
        temperature: 0.8,
        thinkingConfig: { thinkingBudget: 4096 },
        safetySettings: safetySettings,
      }
    });

    for await (const chunk of responseStream) {
      if (signal?.aborted) throw new Error("Aborted");
      const c = chunk as GenerateContentResponse;
      if (c.text) yield c.text;
    }
  } catch (error: any) {
    if (signal?.aborted) return;
    yield `[Lỗi tạo kịch bản: ${error.message}]`;
  }
};

export const generateOriginalWorldStream = async function* (
  settings: StorySettings,
  signal?: AbortSignal
): AsyncGenerator<string, void, unknown> {
  const prompt = `Xây dựng BỐI CẢNH THẾ GIỚI cho truyện: ${settings.genre}. Ý tưởng: ${settings.contextIdea}. Lưu ý: ${settings.authorNote}`;
  try {
    const responseStream = await ai.models.generateContentStream({
      model: MODEL_ID,
      contents: prompt,
      config: {
        systemInstruction: getSystemInstruction(settings.isR18),
        thinkingConfig: { thinkingBudget: 2048 },
        safetySettings: safetySettings,
      }
    });
    for await (const chunk of responseStream) {
      if (signal?.aborted) throw new Error("Aborted");
      const c = chunk as GenerateContentResponse;
      if (c.text) yield c.text;
    }
  } catch (error) { yield `[Lỗi: ${error}]`; }
};

export const generateFanficWorldStream = async function* (
  settings: StorySettings,
  signal?: AbortSignal
): AsyncGenerator<string, void, unknown> {
  const prompt = `Phân tích thế giới đồng nhân: ${settings.originalWork} bởi ${settings.originalAuthor}. Ý tưởng thay đổi: ${settings.idea}. Link: ${settings.referenceLink}`;
  try {
    const responseStream = await ai.models.generateContentStream({
      model: MODEL_ID,
      contents: prompt,
      config: {
        systemInstruction: getSystemInstruction(settings.isR18),
        tools: [{ googleSearch: {} }],
        thinkingConfig: { thinkingBudget: 2048 },
        safetySettings: safetySettings,
      }
    });
    for await (const chunk of responseStream) {
      if (signal?.aborted) throw new Error("Aborted");
      const c = chunk as GenerateContentResponse;
      if (c.text) yield c.text;
    }
  } catch (error) { yield `[Lỗi: ${error}]`; }
};

export const generateOutlineStream = async function* (
  settings: StorySettings,
  signal?: AbortSignal
): AsyncGenerator<string, void, unknown> {
  const plotIdea = settings.type === StoryType.ORIGINAL ? settings.idea : settings.scenarioIdea;
  const prompt = `Lập kịch bản chi tiết chương hồi cho truyện ${settings.genre}. Ý tưởng: ${plotIdea}. Ngôi kể: ${settings.pov}. Thế giới: ${settings.worldSetting}`;
  try {
    const responseStream = await ai.models.generateContentStream({
      model: MODEL_ID,
      contents: prompt,
      config: {
        systemInstruction: getSystemInstruction(settings.isR18),
        thinkingConfig: { thinkingBudget: 4096 },
        safetySettings: safetySettings,
      }
    });
    for await (const chunk of responseStream) {
      if (signal?.aborted) throw new Error("Aborted");
      const c = chunk as GenerateContentResponse;
      if (c.text) yield c.text;
    }
  } catch (error) { yield `[Lỗi: ${error}]`; }
};

export const updateOutlineStream = async function* (
  settings: StorySettings,
  currentOutline: string,
  additionalContent: string,
  signal?: AbortSignal
): AsyncGenerator<string, void, unknown> {
  const prompt = `Cập nhật kịch bản hiện tại với nội dung mới: ${additionalContent}. Kịch bản cũ: ${currentOutline}`;
  try {
    const responseStream = await ai.models.generateContentStream({
      model: MODEL_ID,
      contents: prompt,
      config: { 
        systemInstruction: getSystemInstruction(settings.isR18),
        thinkingConfig: { thinkingBudget: 2048 },
        safetySettings: safetySettings,
      }
    });
    for await (const chunk of responseStream) {
      if (signal?.aborted) throw new Error("Aborted");
      const c = chunk as GenerateContentResponse;
      if (c.text) yield c.text;
    }
  } catch (error) { yield `[Lỗi: ${error}]`; }
};

export const refineOutlineStream = async function* (
  currentOutline: string,
  instruction: string,
  signal?: AbortSignal
): AsyncGenerator<string, void, unknown> {
  const prompt = `Chỉnh sửa kịch bản: ${currentOutline}. Yêu cầu: ${instruction}`;
  try {
    const responseStream = await ai.models.generateContentStream({
      model: MODEL_ID,
      contents: prompt,
      config: { systemInstruction: getSystemInstruction(false), safetySettings: safetySettings }
    });
    for await (const chunk of responseStream) {
      if (signal?.aborted) throw new Error("Aborted");
      const c = chunk as GenerateContentResponse;
      if (c.text) yield c.text;
    }
  } catch (error) { yield `[Lỗi: ${error}]`; }
};

export const generateNextChapterSuggestions = async (
  settings: StorySettings,
  currentChapterIndex: number,
  contextContent: string
): Promise<string[]> => {
  const userInstruction = settings.suggestionInstruction?.trim();
  const prompt = `Gợi ý 3 hướng đi cho chương ${currentChapterIndex + 2}. Nội dung trước: ${contextContent.slice(-2000)}. Chỉ đạo: ${userInstruction}`;
  try {
    const response = await ai.models.generateContent({
      model: MODEL_ID,
      contents: prompt,
      config: {
        systemInstruction: getSystemInstruction(settings.isR18),
        responseMimeType: "application/json",
        responseSchema: { type: Type.ARRAY, items: { type: Type.STRING } },
        safetySettings: safetySettings,
      }
    });
    return response.text ? JSON.parse(response.text) : [];
  } catch (error) { return ["Lỗi gợi ý."]; }
};
