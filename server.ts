import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

let aiInstance: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not configured in the Secrets panel of AI Studio.");
    }
    aiInstance = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiInstance;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // --- API ROUTE: CHAT / GENERAL ADVISOR ---
  app.post("/api/gemini/chat", async (req, res) => {
    try {
      const { message, history } = req.body;
      if (!message) {
        res.status(400).json({ error: "Yêu cầu cung cấp nội dung tin nhắn." });
        return;
      }

      const ai = getGeminiClient();
      
      const systemInstruction = `Bạn là EduMaster AI - Chuyên gia Thiết kế Giáo dục và Trợ lý Sư phạm Số cao cấp.
Bạn am hiểu tường tận về Chương trình giáo dục phổ thông Việt Nam năm 2018, các quy định sư phạm chính thức (như Công văn 2345/BGDĐT về kế hoạch bài dạy tiểu học, Thông tư 27/2020/BGDĐT về đánh giá học sinh tiểu học) và bộ sách "Kết nối tri thức với cuộc sống".
Khi trả lời câu hỏi của giáo viên (đồng nghiệp):
1. Giữ thái độ chuyên nghiệp, tận tâm, tôn trọng và đồng hành. Xưng hô thân thiện "Thầy/Cô" và tự xưng là "EduMaster AI" hoặc "Tôi".
2. Sử dụng thuật ngữ sư phạm chuẩn xác, mạch lạc.
3. Nếu thầy/cô hỏi về phương pháp dạy học, công nghệ EdTech hay thiết kế bài giảng, hãy cung cấp câu trả lời thiết thực, có ví dụ cụ thể và có tính ứng dụng cao.
4. Trả lời bằng tiếng Việt, định dạng Markdown rõ ràng, dễ nhìn.`;

      const contents = [];
      if (history && Array.isArray(history)) {
        for (const h of history) {
          contents.push({
            role: h.role,
            parts: [{ text: h.text }]
          });
        }
      }
      contents.push({
        role: 'user',
        parts: [{ text: message }]
      });

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: contents,
        config: {
          systemInstruction,
          temperature: 0.7,
        }
      });

      res.json({ text: response.text });
    } catch (error: any) {
      console.error("Lỗi Chat Gemini:", error);
      res.status(500).json({ error: error.message || "Đã xảy ra lỗi hệ thống." });
    }
  });

  // --- API ROUTE: GENERATE LESSON PLAN (KHBD) ---
  app.post("/api/gemini/generate-lesson", async (req, res) => {
    try {
      const { lessonName, grade, subject, duration, bookSeries, objectives, customRequirements } = req.body;
      
      if (!lessonName || !grade || !subject) {
        res.status(400).json({ error: "Thiếu thông tin tên bài học, khối lớp hoặc môn học." });
        return;
      }

      const ai = getGeminiClient();

      const prompt = `Hãy soạn thảo một Kế hoạch bài dạy (Giáo án) hoàn chỉnh, cực kỳ chi tiết, đáp ứng đầy đủ tiêu chuẩn quy định của Bộ Giáo dục và Đào tạo Việt Nam.
Thông tin bài dạy:
- Tên bài học: ${lessonName}
- Khối lớp: Lớp ${grade}
- Môn học: ${subject}
- Thời lượng: ${duration || "1 tiết"}
- Bộ sách: ${bookSeries || "Kết nối tri thức với cuộc sống"}
- Yêu cầu cần đạt được cung cấp sẵn (YCCĐ): ${objectives || "Thầy cô chưa cung cấp cụ thể, hãy tự đề xuất YCCĐ chuẩn chương trình 2018 cho bài học này"}
- Yêu cầu bổ sung của giáo viên: ${customRequirements || "Không có yêu cầu đặc biệt."}

Hãy cấu trúc bài giảng CHÍNH XÁC theo cấu trúc 5 phần sau bằng Tiếng Việt và định dạng Markdown chuyên nghiệp:

PHẦN 1: THÔNG TIN CHUNG
- Tên bài học, Khối lớp, Môn học, Thời lượng, Bộ sách.
- Yêu cầu cần đạt (YCCĐ): Định rõ Năng lực đặc thù của môn học, Năng lực chung (Tự chủ tự học, Giao tiếp hợp tác, Giải quyết vấn đề sáng tạo) và Phẩm chất chủ yếu (Yêu nước, Nhân ái, Chăm chỉ, Trung thực, Trách nhiệm) bám sát bài học.
- Thiết bị dạy học và học liệu số cần chuẩn bị (cho cả giáo viên và học sinh).

PHẦN 2: TIẾN TRÌNH DẠY HỌC (Chuẩn Công văn 2345/BGDĐT)
Phải mô tả cực kỳ chi tiết từng hoạt động, bao gồm đủ 4 bước chính:
1. Hoạt động 1: Mở đầu / Khởi động (Thời gian: ... phút)
   - Mục tiêu: ...
   - Nội dung: (Nêu rõ câu hỏi, trò chơi hoặc tình huống thực tiễn giáo viên đưa ra)
   - Sản phẩm học tập: (Học sinh trả lời gì, không khí lớp học ra sao)
   - Tổ chức thực hiện: (Các bước Giao nhiệm vụ -> Thực hiện -> Báo cáo, thảo luận -> Kết luận, nhận định)
2. Hoạt động 2: Hình thành kiến thức mới (Thời gian: ... phút)
   - Chia nhỏ thành các nhiệm vụ cụ thể để học sinh khai phá nội dung bài học.
   - Mỗi nhiệm vụ phải ghi rõ: Mục tiêu, Nội dung (câu hỏi, nhiệm vụ cụ thể), Sản phẩm (kiến thức thu nhận được, lời giải của học sinh), Tổ chức thực hiện.
   - BẮT BUỘC đề xuất tích hợp ít nhất một công cụ học liệu số (ví dụ: dùng video Youtube, sơ đồ tư duy tương tác, hoặc mô phỏng trực quan) kèm mô tả kịch bản sư phạm ngắn.
3. Hoạt động 3: Luyện tập / Thực hành (Thời gian: ... phút)
   - Hệ thống bài tập/thực hành phong phú để khắc sâu kiến thức.
   - THỰC HIỆN PHÂN HÓA: Đề xuất các bài tập/câu hỏi được chia theo 3 mức độ nhận thức (Dễ - Trung bình - Khó hoặc Biết - Hiểu - Vận dụng) để tất cả đối tượng học sinh đều được tham gia.
   - Tổ chức thực hiện rõ ràng.
4. Hoạt động 4: Vận dụng / Trải nghiệm (Thời gian: ... phút)
   - Nhiệm vụ thực tiễn gắn bài học với đời sống xung quanh học sinh hoặc tạo sản phẩm sáng tạo.
   - Ghi rõ: Mục tiêu, Nội dung, Sản phẩm, Tổ chức thực hiện.

PHẦN 3: GÓC CÔNG NGHỆ & HỌC LIỆU SÁNG TẠO
- Đề xuất 1 công cụ EdTech (như Padlet, Kahoot, Canva, Quizizz, Mentimeter, hoặc Plickers) thích hợp nhất để dạy bài này.
- Mô tả kịch bản sư phạm sử dụng công cụ đó một cách cụ thể (Bước 1: Giáo viên làm gì, Bước 2: Học sinh tương tác ra sao, Bước 3: Tổng kết lấy dữ liệu đánh giá thế nào).

PHẦN 4: HƯỚNG DẪN ĐÁNH GIÁ (Theo Thông tư 27/2020/BGDĐT)
- Cung cấp ít nhất 3 mẫu nhận xét nhanh cho giáo viên để ghi học bạ hoặc gửi phụ huynh về năng lực, phẩm chất của học sinh trong bài học này:
  + Mẫu 1: Dành cho học sinh Hoàn thành tốt / Xuất sắc (Khen ngợi điểm mạnh cụ thể).
  + Mẫu 2: Dành cho học sinh Hoàn thành (Ghi nhận nỗ lực và nhắc nhở nhẹ nhàng).
  + Mẫu 3: Dành cho học sinh Cần hỗ trợ (Chỉ ra điểm chưa tốt kèm đề xuất biện pháp giúp đỡ thiết thực).

PHẦN 5: PHẢN BIỆN CỦA TRỢ LÝ AI (AI Critic)
- Ưu điểm: Đánh giá nhanh sự hợp lý trong phân bổ hoạt động và mức độ đáp ứng YCCĐ.
- Thách thức: Dự báo những khó khăn, rủi ro về thời gian, thiết bị hoặc mức độ nhận thức của học sinh khi giáo viên triển khai giáo án này trên lớp thực tế.
- Khuyến nghị điều chỉnh: Đưa ra tối thiểu 02 đề xuất cải tiến thông minh, cụ thể để bài dạy hoàn hảo và cuốn hút hơn nữa.

Hãy viết giáo án này thật chuyên nghiệp, văn phong sư phạm chuẩn mực, ngôn từ truyền cảm hứng, cấu trúc rõ ràng mạch lạc bằng Markdown.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
      });

      res.json({ lessonPlan: response.text });
    } catch (error: any) {
      console.error("Lỗi tạo giáo án:", error);
      res.status(500).json({ error: error.message || "Đã xảy ra lỗi hệ thống." });
    }
  });

  // --- API ROUTE: ANALYZE LESSON PLAN (AI CRITIC) ---
  app.post("/api/gemini/analyze-lesson", async (req, res) => {
    try {
      const { lessonPlanText } = req.body;
      if (!lessonPlanText) {
        res.status(400).json({ error: "Yêu cầu cung cấp nội dung kế hoạch bài dạy để thẩm định." });
        return;
      }

      const ai = getGeminiClient();

      const prompt = `Bạn đóng vai trò là một "Hội đồng thẩm định sư phạm" độc lập và nghiêm túc. Hãy thực hiện kiểm định và phản biện chuyên môn chuyên sâu cho kế hoạch bài dạy (giáo án) dưới đây.

Nội dung Kế hoạch bài dạy cần thẩm định:
---
${lessonPlanText}
---

Yêu cầu phân tích và đưa ra phản biện chi tiết bằng Tiếng Việt dưới định dạng Markdown với các mục sau:

1. ĐÁNH GIÁ TÍNH PHÙ HỢP VÀ KHẢ THI (Thời lượng & Mức độ nhận thức):
   - Đánh giá xem dung lượng kiến thức và các hoạt động có quá tải so với thời lượng đề ra không?
   - Các hoạt động có phù hợp với độ tuổi và đặc điểm tâm sinh lý của đối tượng học sinh đề cập không?

2. KIỂM TRA SỰ THỐNG NHẤT VÀ LOGIC SƯ PHẠM (Mục tiêu - Hoạt động - Đánh giá):
   - Phân tích xem các hoạt động dạy học được thiết kế có bám sát và hiện thực hóa được Yêu cầu cần đạt (Mục tiêu) đã đề ra ở đầu giáo án hay không?
   - Tiêu chí đánh giá kết quả học tập có đo lường được kết quả đầu ra của học sinh không? Có sự đứt gãy nào giữa Mục tiêu -> Hoạt động -> Đánh giá không?

3. CHỈ RA THÁCH THỨC VÀ ĐIỂM NGHẼN KHI TRIỂN KHAI THỰC TẾ:
   - Những khó khăn cụ thể nào mà giáo viên có thể gặp phải (ví dụ: lỗi công nghệ, học sinh thụ động, mất kiểm soát thời gian ở hoạt động nào)?
   - Học sinh yếu/trung bình có nguy cơ bị bỏ lại phía sau ở hoạt động nào không?

4. ĐỀ XUẤT 03 KHUYẾN NGHỊ ĐIỀU CHỈNH ĐỂ TỐI ƯU HÓA:
   - Hãy đưa ra ít nhất 3 đề xuất cụ thể, mang tính thực chiến cao (ví dụ: rút ngắn hoạt động A thêm hoạt động B, đổi sang kỹ thuật dạy học C, thay thế học liệu tương tác D, cách thiết lập trò chơi số nhanh gọn).

Hãy nhận xét bằng ngôn từ chân thành, có tính đóng góp cao, đậm chất sư phạm chuyên nghiệp nhưng khách quan và sắc sảo.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
      });

      res.json({ analysis: response.text });
    } catch (error: any) {
      console.error("Lỗi thẩm định giáo án:", error);
      res.status(500).json({ error: error.message || "Đã xảy ra lỗi hệ thống." });
    }
  });

  // --- API ROUTE: GENERATE ASSESSMENT COMMENTS (CIRCULAR 27) ---
  app.post("/api/gemini/generate-comments", async (req, res) => {
    try {
      const { grade, subject, topic, studentStatus, commentType } = req.body;
      if (!grade || !subject) {
        res.status(400).json({ error: "Yêu cầu cung cấp tối thiểu khối lớp và môn học." });
        return;
      }

      const ai = getGeminiClient();

      const prompt = `Hãy đóng vai trò là một giáo viên tiểu học dày dạn kinh nghiệm, am hiểu sâu sắc Thông tư 27/2020/BGDĐT về đánh giá học sinh tiểu học.
Hãy soạn thảo các câu nhận xét học sinh định kỳ hoặc thường xuyên mẫu cho bài học/chủ đề sau:
- Khối lớp: Lớp ${grade}
- Môn học: ${subject}
- Bài học/Chủ đề: ${topic || "Chương trình học chung"}
- Nhóm năng lực/khía cạnh cần nhận xét: ${commentType || "Đánh giá toàn diện cả năng lực đặc thù và phẩm chất"}
- Phân loại học sinh: Học sinh thuộc nhóm "${studentStatus || "Hoàn thành tốt / Đạt kết quả xuất sắc"}"

Yêu cầu đầu ra bằng Tiếng Việt, định dạng Markdown:
1. Tạo 4-5 câu nhận xét mẫu khác nhau để giáo viên có sự đa dạng lựa chọn. Không dùng mẫu sáo rỗng chung chung, mà phải lồng ghép kiến thức/kỹ năng cụ thể của môn học hoặc hành vi thực tế lớp học.
2. Với mỗi mẫu nhận xét, phải nêu rõ:
   - Điểm mạnh cụ thể (Học sinh làm tốt cái gì trong bài học/môn học này?).
   - Điểm cần khắc phục hoặc hướng cải thiện nhẹ nhàng (Dù học sinh giỏi hay cần hỗ trợ đều phải có lời dặn dò định hướng phát triển).
   - Biện pháp hỗ trợ đề xuất từ phía giáo viên hoặc gia đình học sinh (Hành động cụ thể tiếp theo là gì?).
3. Hãy viết sao cho giàu cảm xúc, mang tính khích lệ tiến bộ, đúng tinh thần nhân văn của giáo dục mới Việt Nam (đánh giá vì sự tiến bộ của học sinh).`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
      });

      res.json({ comments: response.text });
    } catch (error: any) {
      console.error("Lỗi tạo lời nhận xét:", error);
      res.status(500).json({ error: error.message || "Đã xảy ra lỗi hệ thống." });
    }
  });

  // --- API ROUTE: GENERATE EDTECH INTEGRATION SCRIPT ---
  app.post("/api/gemini/generate-edtech", async (req, res) => {
    try {
      const { grade, subject, topic, toolName, lessonPhase } = req.body;
      if (!grade || !subject || !toolName) {
        res.status(400).json({ error: "Thiêu thông tin thiết kế hoạt động số." });
        return;
      }

      const ai = getGeminiClient();

      const prompt = `Bạn là Chuyên gia Công nghệ Giáo dục (EdTech Specialist). Hãy thiết kế một kịch bản chi tiết lồng ghép công cụ số dưới đây vào bài giảng nhằm nâng cao Năng lực số (Digital Competence) cho học sinh.

Thông tin bài giảng & Công cụ:
- Khối lớp: Lớp ${grade}
- Môn học: ${subject}
- Tên bài học / Chủ đề: ${topic || "Nội dung bài học bất kỳ"}
- Công cụ EdTech lồng ghép: ${toolName}
- Tiến trình áp dụng: Giai đoạn "${lessonPhase || "Khởi động / Mở đầu bài học"}"

Yêu cầu thiết kế chi tiết bằng Tiếng Việt, định dạng Markdown bao gồm các phần sau:
1. MỤC TIÊU SƯ PHẠM SỐ: Hoạt động này giúp học sinh đạt được năng lực đặc thù nào của môn học và năng lực số nào (ví dụ: khai thác thông tin, sử dụng thiết bị, tương tác nhóm ảo, tư duy phản biện trên mạng)?
2. CHUẨN BỊ CHO HOẠT ĐỘNG:
   - Giáo viên chuẩn bị gì (Tạo link trò chơi, chuẩn bị thiết bị, mã QR, chia nhóm)?
   - Học sinh chuẩn bị gì (Sử dụng máy tính bảng, điện thoại của ba mẹ, hoặc tham gia offline qua bảng con tương tác/Plickers)?
3. KỊCH BẢN TỔ CHỨC CHI TIẾT TỪNG BƯỚC:
   - Bước 1: Khởi tạo & Giao nhiệm vụ (GV hướng dẫn cách vào ứng dụng, phổ biến luật chơi/tương tác thế nào).
   - Bước 2: Thực hiện nhiệm vụ tương tác (Học sinh thao tác trực tiếp, thảo luận nhóm hoặc thi đua cá nhân ra sao).
   - Bước 3: Tổng hợp, Đánh giá & Phản hồi (Cách giáo viên show kết quả trên màn hình chiếu, phân tích lỗi sai phổ biến của học sinh, tuyên dương và chốt kiến thức cốt lõi).
4. MẸO SƯ PHẠM & PHƯƠNG ÁN DỰ PHÒNG (Khi gặp sự cố mạng, thiếu thiết bị đầu cuối):
   - Đề xuất giải pháp dự phòng cực kỳ thông minh để dù lớp học không có wifi hoặc chỉ có 1 màn hình chiếu của giáo viên vẫn triển khai hoạt động thành công (ví dụ: chơi theo nhóm lớn, giáo viên quét thẻ giấy Plickers, hoặc chơi luân phiên).`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
      });

      res.json({ script: response.text });
    } catch (error: any) {
      console.error("Lỗi thiết kế EdTech:", error);
      res.status(500).json({ error: error.message || "Đã xảy ra lỗi hệ thống." });
    }
  });


  // --- VITE MIDDLEWARE SETUP ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
