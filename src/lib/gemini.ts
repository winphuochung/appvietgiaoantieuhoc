import { GoogleGenAI } from "@google/genai";

export const getApiKey = () => {
  return localStorage.getItem("GEMINI_API_KEY");
};

export const setApiKey = (key: string) => {
  localStorage.setItem("GEMINI_API_KEY", key);
};

export const getSelectedModel = () => {
  return localStorage.getItem("GEMINI_SELECTED_MODEL") || "gemini-3-flash-preview";
};

export const setSelectedModel = (model: string) => {
  localStorage.setItem("GEMINI_SELECTED_MODEL", model);
};

export const getGeminiClient = () => {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error("Chưa cấu hình API Key. Vui lòng vào Cài đặt để thêm API Key.");
  }
  return new GoogleGenAI({
    apiKey,
  });
};

const FALLBACK_MODELS = [
  "gemini-3-flash-preview",
  "gemini-3-pro-preview",
  "gemini-2.5-flash"
];

export const generateContentWithFallback = async (prompt: string | any[], systemInstruction?: string) => {
  const ai = getGeminiClient();
  const selectedModel = getSelectedModel();
  
  // Create a queue of models to try: [selectedModel, ...fallbackModels without selectedModel]
  const modelsToTry = [selectedModel, ...FALLBACK_MODELS.filter(m => m !== selectedModel)];
  
  let lastError: any = null;

  for (const model of modelsToTry) {
    try {
      console.log(`[Gemini API] Đang gọi model: ${model}`);
      
      const config: any = {
        temperature: 0.7,
      };
      if (systemInstruction) {
        config.systemInstruction = systemInstruction;
      }

      const response = await ai.models.generateContent({
        model: model,
        contents: prompt,
        config: config
      });

      console.log(`[Gemini API] Thành công với model: ${model}`);
      return response.text;
    } catch (error: any) {
      console.warn(`[Gemini API] Lỗi với model ${model}:`, error);
      lastError = error;
      // Continue to the next model in the fallback list
    }
  }

  // If all models fail, throw the last error
  console.error("[Gemini API] Tất cả các model đều thất bại.");
  throw new Error(lastError?.message || "Lỗi kết nối API. Vui lòng kiểm tra lại API Key hoặc thử lại sau.");
};
