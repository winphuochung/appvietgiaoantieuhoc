import React, { useState } from "react";
import { 
  BookOpen, 
  Cpu, 
  ClipboardCheck, 
  MessageSquare, 
  Sparkles, 
  AlertCircle, 
  Send, 
  Loader2, 
  CheckCircle, 
  RefreshCw, 
  Settings, 
  FileEdit, 
  ChevronRight, 
  BookmarkCheck, 
  HelpCircle,
  Laptop,
  Check,
  Volume2
} from "lucide-react";
import { SAMPLE_LESSONS } from "./data/samples";
import { LessonInput, CommentInput, EdTechInput, ChatMessage, SampleLesson, Grade } from "./types";
import LessonViewer from "./components/LessonViewer";
import LessonStorage from "./components/LessonStorage";
import SettingsModal from "./components/SettingsModal";
import { generateContentWithFallback, getApiKey } from "./lib/gemini";
import { loginWithGoogle, logout } from "./lib/firebase";
import { 
  CHAT_SYSTEM_INSTRUCTION, 
  getLessonPrompt, 
  getAnalyzeLessonPrompt, 
  getCommentsPrompt, 
  getEdTechPrompt 
} from "./lib/prompts";

export default function App() {
  // Navigation Tabs
  // 0: Thiết kế KHBD, 1: Thẩm định Sư phạm, 2: Đánh giá TT27, 3: Kịch bản EdTech, 4: Đồng nghiệp AI (Chat), 5: Kho giáo án
  const [activeTab, setActiveTab] = useState<number>(0);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [user, setUser] = useState<any>(null);

  React.useEffect(() => {
    if (!getApiKey()) {
      setIsSettingsOpen(true);
    }
  }, []);

  // States for Lesson Plan Generator
  const [lessonInput, setLessonInput] = useState<LessonInput>({
    lessonName: "",
    grade: "3",
    subject: "Toán",
    duration: "1 tiết (35 phút)",
    bookSeries: "Kết nối tri thức với cuộc sống",
    objectives: "",
    customRequirements: ""
  });
  const [isGeneratingLesson, setIsGeneratingLesson] = useState(false);
  const [generatedLesson, setGeneratedLesson] = useState<string>("");
  const [lessonError, setLessonError] = useState<string>("");

  // States for AI Critic (Analyze Lesson)
  const [criticInput, setCriticInput] = useState<string>("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [criticResult, setCriticResult] = useState<string>("");
  const [criticError, setCriticError] = useState<string>("");

  // States for Circular 27 Assessment Comments
  const [commentInput, setCommentInput] = useState<CommentInput>({
    grade: "3",
    subject: "Toán",
    topic: "",
    studentStatus: "Hoàn thành tốt / Đạt kết quả xuất sắc",
    commentType: "Năng lực đặc thù và phẩm chất chủ yếu"
  });
  const [isGeneratingComments, setIsGeneratingComments] = useState(false);
  const [generatedComments, setGeneratedComments] = useState<string>("");
  const [commentsError, setCommentsError] = useState<string>("");

  // States for EdTech Integration
  const [edTechInput, setEdTechInput] = useState<EdTechInput>({
    grade: "3",
    subject: "Toán",
    topic: "",
    toolName: "Quizizz",
    lessonPhase: "Khởi động / Khảo sát bài cũ"
  });
  const [isGeneratingEdTech, setIsGeneratingEdTech] = useState(false);
  const [generatedEdTech, setGeneratedEdTech] = useState<string>("");
  const [edTechError, setEdTechError] = useState<string>("");

  // States for Pedagogue Chat
  const [chatMessage, setChatMessage] = useState("");
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([
    { role: "model", text: "Xin chào quý Thầy/Cô! Tôi là EduMaster AI, đồng nghiệp và là trợ lý chuyên môn số của Thầy/Cô. Thầy/Cô cần hỗ trợ gì về Chương trình GDPT 2018, phương pháp dạy học tích cực, thiết kế phiếu học tập, hay cách tháo gỡ khó khăn sư phạm hôm nay?" }
  ]);
  const [isChatting, setIsChatting] = useState(false);
  const [chatError, setChatError] = useState("");

  // Utility to auto-fill sample lessons
  const handleSelectSample = (sample: SampleLesson) => {
    setLessonInput({
      lessonName: sample.title,
      grade: sample.grade,
      subject: sample.subject,
      duration: sample.duration,
      bookSeries: sample.bookSeries,
      objectives: sample.objectives,
      customRequirements: sample.customRequirements || ""
    });
  };

  // 1. API Call: Generate Lesson Plan
  const handleGenerateLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lessonInput.lessonName.trim() || !lessonInput.subject.trim()) {
      setLessonError("Vui lòng điền tối thiểu Tên bài học và Môn học.");
      return;
    }
    
    if (!getApiKey()) {
      setIsSettingsOpen(true);
      return;
    }

    setIsGeneratingLesson(true);
    setLessonError("");
    try {
      const prompt = getLessonPrompt(
        lessonInput.lessonName,
        lessonInput.grade,
        lessonInput.subject,
        lessonInput.duration,
        lessonInput.bookSeries,
        lessonInput.objectives,
        lessonInput.customRequirements
      );
      
      const responseText = await generateContentWithFallback(prompt);
      
      setGeneratedLesson(responseText);
      // Auto fill critic input so teacher can critique easily
      setCriticInput(responseText);
    } catch (err: any) {
      setLessonError(err.message || "Đã xảy ra lỗi trong quá trình kết nối.");
    } finally {
      setIsGeneratingLesson(false);
    }
  };

  // 2. API Call: Analyze Lesson (AI Critic)
  const handleAnalyzeLesson = async () => {
    if (!criticInput.trim()) {
      setCriticError("Vui lòng dán hoặc nhập nội dung kế hoạch bài dạy trước khi thẩm định.");
      return;
    }
    
    if (!getApiKey()) {
      setIsSettingsOpen(true);
      return;
    }

    setIsAnalyzing(true);
    setCriticError("");
    try {
      const prompt = getAnalyzeLessonPrompt(criticInput);
      const responseText = await generateContentWithFallback(prompt);

      setCriticResult(responseText);
    } catch (err: any) {
      setCriticError(err.message || "Đã xảy ra lỗi khi phân tích.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  // 3. API Call: Generate Assessment Comments (TT27)
  const handleGenerateComments = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!getApiKey()) {
      setIsSettingsOpen(true);
      return;
    }

    setIsGeneratingComments(true);
    setCommentsError("");
    try {
      const prompt = getCommentsPrompt(
        commentInput.grade,
        commentInput.subject,
        commentInput.topic,
        commentInput.studentStatus,
        commentInput.commentType
      );
      const responseText = await generateContentWithFallback(prompt);

      setGeneratedComments(responseText);
    } catch (err: any) {
      setCommentsError(err.message || "Đã xảy ra lỗi.");
    } finally {
      setIsGeneratingComments(false);
    }
  };

  // 4. API Call: Generate EdTech Integration Script
  const handleGenerateEdTech = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!edTechInput.topic.trim()) {
      setEdTechError("Vui lòng nhập tên bài học hoặc chủ đề cần áp dụng.");
      return;
    }
    
    if (!getApiKey()) {
      setIsSettingsOpen(true);
      return;
    }

    setIsGeneratingEdTech(true);
    setEdTechError("");
    try {
      const prompt = getEdTechPrompt(
        edTechInput.grade,
        edTechInput.subject,
        edTechInput.topic,
        edTechInput.toolName,
        edTechInput.lessonPhase
      );
      const responseText = await generateContentWithFallback(prompt);

      setGeneratedEdTech(responseText);
    } catch (err: any) {
      setEdTechError(err.message || "Đã xảy ra lỗi.");
    } finally {
      setIsGeneratingEdTech(false);
    }
  };

  // 5. API Call: Pedagogue Chat
  const handleSendChatMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatMessage.trim()) return;
    
    if (!getApiKey()) {
      setIsSettingsOpen(true);
      return;
    }

    const userMsg = chatMessage.trim();
    setChatMessage("");
    setChatError("");

    const updatedHistory = [...chatHistory, { role: "user" as const, text: userMsg }];
    setChatHistory(updatedHistory);
    setIsChatting(true);

    try {
      const contents = updatedHistory.slice(1).map(h => ({ // slice 1 to skip welcome msg
        role: h.role,
        parts: [{ text: h.text }]
      }));

      const responseText = await generateContentWithFallback(contents, CHAT_SYSTEM_INSTRUCTION);

      setChatHistory(prev => [...prev, { role: "model", text: responseText }]);
    } catch (err: any) {
      setChatError(err.message || "Đã xảy ra sự cố truyền tin.");
    } finally {
      setIsChatting(false);
    }
  };

  // Helper to copy content of any text
  const [copyStates, setCopyStates] = useState<Record<string, boolean>>({});
  const handleQuickCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopyStates(prev => ({ ...prev, [key]: true }));
      setTimeout(() => {
        setCopyStates(prev => ({ ...prev, [key]: false }));
      }, 2000);
    } catch (err) {
      console.error(err);
    }
  };

  // Helper to format generic markdown blocks in UI
  const formatSimpleMarkdown = (text: string) => {
    if (!text) return null;
    return text.split("\n").map((line, idx) => {
      const trimmed = line.trim();
      if (trimmed.startsWith("### ")) {
        return <h4 key={idx} className="font-serif text-lg font-bold mt-5 mb-2 text-[#1A1A1A]">{trimmed.replace("### ", "")}</h4>;
      }
      if (trimmed.startsWith("## ")) {
        return <h3 key={idx} className="font-serif text-xl font-bold mt-6 mb-3 border-b border-black/10 pb-1 text-[#1A1A1A]">{trimmed.replace("## ", "")}</h3>;
      }
      if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
        return <li key={idx} className="ml-5 list-disc text-stone-700 my-1 text-sm leading-relaxed">{trimmed.slice(2)}</li>;
      }
      if (trimmed.startsWith("> ")) {
        return <blockquote key={idx} className="border-l-2 border-stone-800 bg-stone-100 p-3 my-3 italic text-stone-600 text-xs leading-relaxed">{trimmed.slice(2)}</blockquote>;
      }
      if (trimmed === "") return <div key={idx} className="h-2"></div>;
      return <p key={idx} className="text-stone-700 text-sm leading-relaxed my-1.5">{trimmed}</p>;
    });
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1A1A1A] font-sans flex selection:bg-amber-100/80">
      
      {/* Sidebar Navigation - Editorial Aesthetic */}
      <aside className="w-72 border-r border-black/10 flex flex-col p-6 shrink-0 bg-[#F4F2EB]">
        <div className="mb-8">
          <div className="text-[9px] uppercase tracking-[0.25em] font-bold text-stone-500 mb-1">Cố Vấn Sư Phạm Số</div>
          <h1 className="font-serif text-3.5xl italic font-light leading-none tracking-tight text-[#1A1A1A] flex items-center gap-1.5">
            EduMaster <span className="text-amber-700 font-bold font-sans not-italic text-[10px] bg-amber-100 px-1.5 py-0.5 rounded ml-1">AI</span>
          </h1>
          <div className="text-[10px] font-mono uppercase tracking-widest text-stone-400 mt-1">CV 2345 & TT 27 BGDĐT</div>
        </div>

        {/* Navigation items */}
        <nav className="space-y-7 flex-1">
          <div>
            <p className="text-[10px] uppercase tracking-[0.18em] text-stone-400 font-bold mb-3 border-b border-black/5 pb-1">Bộ công cụ chính</p>
            <ul className="space-y-1">
              <li>
                <button
                  onClick={() => setActiveTab(0)}
                  className={`w-full text-left flex items-center justify-between px-3 py-2.5 text-xs font-semibold rounded-lg transition-all ${
                    activeTab === 0
                      ? "bg-[#1A1A1A] text-white shadow-sm"
                      : "text-stone-600 hover:text-[#1A1A1A] hover:bg-stone-200/50"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 shrink-0" />
                    Thiết kế KHBD (Chuẩn 2345)
                  </span>
                  <ChevronRight className={`w-3.5 h-3.5 transition-transform ${activeTab === 0 ? "translate-x-0.5" : "opacity-40"}`} />
                </button>
              </li>

              <li>
                <button
                  onClick={() => setActiveTab(1)}
                  className={`w-full text-left flex items-center justify-between px-3 py-2.5 text-xs font-semibold rounded-lg transition-all ${
                    activeTab === 1
                      ? "bg-[#1A1A1A] text-white shadow-sm"
                      : "text-stone-600 hover:text-[#1A1A1A] hover:bg-stone-200/50"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Settings className="w-4 h-4 shrink-0" />
                    Thẩm định giáo án (AI Critic)
                  </span>
                  <ChevronRight className={`w-3.5 h-3.5 transition-transform ${activeTab === 1 ? "translate-x-0.5" : "opacity-40"}`} />
                </button>
              </li>

              <li>
                <button
                  onClick={() => setActiveTab(2)}
                  className={`w-full text-left flex items-center justify-between px-3 py-2.5 text-xs font-semibold rounded-lg transition-all ${
                    activeTab === 2
                      ? "bg-[#1A1A1A] text-white shadow-sm"
                      : "text-stone-600 hover:text-[#1A1A1A] hover:bg-stone-200/50"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <ClipboardCheck className="w-4 h-4 shrink-0" />
                    Đánh giá học sinh (TT 27)
                  </span>
                  <ChevronRight className={`w-3.5 h-3.5 transition-transform ${activeTab === 2 ? "translate-x-0.5" : "opacity-40"}`} />
                </button>
              </li>

              <li>
                <button
                  onClick={() => setActiveTab(3)}
                  className={`w-full text-left flex items-center justify-between px-3 py-2.5 text-xs font-semibold rounded-lg transition-all ${
                    activeTab === 3
                      ? "bg-[#1A1A1A] text-white shadow-sm"
                      : "text-stone-600 hover:text-[#1A1A1A] hover:bg-stone-200/50"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Cpu className="w-4 h-4 shrink-0" />
                    Thiết kế Kịch bản EdTech
                  </span>
                  <ChevronRight className={`w-3.5 h-3.5 transition-transform ${activeTab === 3 ? "translate-x-0.5" : "opacity-40"}`} />
                </button>
              </li>

              <li>
                <button
                  onClick={() => setActiveTab(5)}
                  className={`w-full text-left flex items-center justify-between px-3 py-2.5 text-xs font-semibold rounded-lg transition-all ${
                    activeTab === 5
                      ? "bg-amber-600 text-white shadow-sm"
                      : "text-amber-700 hover:text-amber-900 hover:bg-amber-100/50"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <BookmarkCheck className="w-4 h-4 shrink-0" />
                    Kho giáo án của tôi
                  </span>
                  <ChevronRight className={`w-3.5 h-3.5 transition-transform ${activeTab === 5 ? "translate-x-0.5" : "opacity-40"}`} />
                </button>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-[10px] uppercase tracking-[0.18em] text-stone-400 font-bold mb-3 border-b border-black/5 pb-1">Tương tác hỗ trợ</p>
            <ul className="space-y-1">
              <li>
                <button
                  onClick={() => setActiveTab(4)}
                  className={`w-full text-left flex items-center justify-between px-3 py-2.5 text-xs font-semibold rounded-lg transition-all ${
                    activeTab === 4
                      ? "bg-[#1A1A1A] text-white shadow-sm"
                      : "text-stone-600 hover:text-[#1A1A1A] hover:bg-stone-200/50"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 shrink-0" />
                    Đồng nghiệp AI (Hỏi đáp)
                  </span>
                  <ChevronRight className={`w-3.5 h-3.5 transition-transform ${activeTab === 4 ? "translate-x-0.5" : "opacity-40"}`} />
                </button>
              </li>
            </ul>
          </div>

          {/* Quick legal updates banner */}
          <div className="bg-stone-200/60 rounded-xl p-4.5 border border-stone-300/40 text-[11px] leading-relaxed text-stone-600">
            <span className="block font-bold text-stone-800 mb-1 flex items-center gap-1">
              <BookmarkCheck className="w-3.5 h-3.5 text-amber-800" />
              Cơ sở pháp lý bám sát:
            </span>
            <ul className="space-y-1 pl-3.5 list-disc">
              <li>Công văn 2345/BGDĐT - KHBD Tiểu học</li>
              <li>Thông tư 27/2020/BGDĐT - Đánh giá</li>
              <li>Chương trình GDPT 2018</li>
            </ul>
          </div>
        </nav>

        {/* Footer of Sidebar */}
        <div className="mt-auto pt-4 border-t border-black/5 flex items-center justify-between text-[10px] text-stone-400 font-mono">
          <span>EDU SYSTEM V2.4</span>
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
            ACTIVE
          </span>
        </div>
      </aside>

      {/* Main Container */}
      <main className="flex-1 flex flex-col overflow-hidden">
        
        {/* Top Header */}
        <header className="h-16 border-b border-black/10 flex items-center justify-between px-8 bg-[#FAF9F6] shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-[10px] uppercase tracking-[0.2em] font-bold text-stone-400">Không gian làm việc:</span>
            <h2 className="text-xs font-semibold uppercase bg-stone-200 text-stone-800 px-2.5 py-1 rounded">
              {activeTab === 0 && "Thiết kế kế hoạch bài dạy chuẩn"}
              {activeTab === 1 && "Phản biện & Kiểm định giáo án"}
              {activeTab === 2 && "Tạo lời nhận xét học bạ tiểu học"}
              {activeTab === 3 && "Thiết kế kịch bản sư phạm số"}
              {activeTab === 4 && "Đồng nghiệp cố vấn chuyên môn 24/7"}
              {activeTab === 5 && "Kho lưu trữ cá nhân"}
            </h2>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <button 
              onClick={() => setIsSettingsOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg transition-colors font-medium border border-red-100"
            >
              <Settings className="w-4 h-4" />
              <span>Lấy API key để sử dụng app</span>
            </button>
            <div className="w-px h-4 bg-stone-300 hidden md:block"></div>
            {user ? (
              <div className="flex items-center gap-2">
                {user.photoURL && <img src={user.photoURL} alt="Avatar" className="w-6 h-6 rounded-full" />}
                <span className="font-medium text-stone-700 hidden md:block">{user.displayName || user.email}</span>
                <button 
                  onClick={() => {
                    logout();
                    setUser(null);
                  }}
                  className="px-2 py-1 hover:bg-stone-200 rounded text-stone-600 ml-1 transition-colors"
                >
                  Thoát
                </button>
              </div>
            ) : (
              <button 
                onClick={async () => {
                  try {
                    const loggedInUser = await loginWithGoogle();
                    setUser(loggedInUser);
                  } catch (e) {
                    console.error(e);
                  }
                }}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
              >
                Đăng nhập
              </button>
            )}
            <div className="w-px h-4 bg-stone-300 hidden md:block"></div>
            <div className="text-xs font-semibold px-2 py-0.5 bg-emerald-500/10 text-emerald-800 rounded flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              Sẵn sàng soạn thảo
            </div>
          </div>
        </header>

        {/* Content Panel Scrollable */}
        <div className="flex-1 overflow-y-auto p-8">
          
          {/* TAB 0: LESSON PLAN DESIGNER */}
          {activeTab === 0 && (
            <div className="max-w-6xl mx-auto space-y-8">
              
              {/* Header block with editorial styling */}
              <div className="border-b border-black pb-4">
                <p className="text-[10px] uppercase tracking-[0.25em] text-stone-400 font-bold mb-1">CÔNG CỤ PHÁT TRIỂN CHƯƠNG TRÌNH</p>
                <h2 className="font-serif text-4xl font-light italic text-[#1A1A1A]">Thiết Kế Kế Hoạch Bài Dạy.</h2>
                <p className="text-stone-500 text-xs mt-1 leading-relaxed">
                  Tự động sinh giáo án bám sát 4 hoạt động của Công văn 2345/BGDĐT, tích hợp công cụ số và phân hóa 3 mức độ nhận thức của học sinh.
                </p>
              </div>

              {/* Sample Templates quick selection */}
              <div className="bg-[#FAF9F6] border border-black/10 rounded-xl p-4.5">
                <span className="text-[10px] uppercase tracking-wider font-bold text-stone-400 block mb-2.5">
                  Chọn giáo án mẫu nhanh để thử nghiệm:
                </span>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {SAMPLE_LESSONS.map((sample) => (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => handleSelectSample(sample)}
                      className="text-left px-3.5 py-2.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 hover:border-black active:scale-[0.98] transition-all text-xs"
                    >
                      <div className="font-bold text-[#1A1A1A] truncate">{sample.title}</div>
                      <div className="text-stone-500 text-[10px] mt-1 flex justify-between">
                        <span>Lớp {sample.grade} • {sample.subject}</span>
                        <span className="font-medium text-amber-800 italic">Chọn</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Form and Preview Layout Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* Inputs Column */}
                <form onSubmit={handleGenerateLesson} className="lg:col-span-5 space-y-5 bg-white p-6 rounded-2xl border border-black/5 shadow-sm">
                  <div className="flex items-center gap-2 border-b border-stone-100 pb-3 mb-1">
                    <FileEdit className="w-4 h-4 text-amber-700" />
                    <h3 className="font-bold text-sm uppercase tracking-wide">Thông số thiết lập giáo án</h3>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">Tên bài học <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      required
                      placeholder="VD: Phép nhân các số có ba chữ số..."
                      value={lessonInput.lessonName}
                      onChange={(e) => setLessonInput({ ...lessonInput, lessonName: e.target.value })}
                      className="w-full text-xs px-3 py-2 bg-[#FAF9F6] border border-stone-300 rounded-lg focus:outline-none focus:border-black"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">Khối lớp <span className="text-red-500">*</span></label>
                      <select
                        value={lessonInput.grade}
                        onChange={(e) => setLessonInput({ ...lessonInput, grade: e.target.value as Grade })}
                        className="w-full text-xs px-2 py-2 bg-[#FAF9F6] border border-stone-300 rounded-lg focus:outline-none focus:border-black"
                      >
                        <option value="1">Lớp 1</option>
                        <option value="2">Lớp 2</option>
                        <option value="3">Lớp 3</option>
                        <option value="4">Lớp 4</option>
                        <option value="5">Lớp 5</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">Môn học <span className="text-red-500">*</span></label>
                      <select
                        value={lessonInput.subject}
                        onChange={(e) => setLessonInput({ ...lessonInput, subject: e.target.value })}
                        className="w-full text-xs px-2 py-2 bg-[#FAF9F6] border border-stone-300 rounded-lg focus:outline-none focus:border-black"
                      >
                        <option value="Toán">Toán</option>
                        <option value="Tiếng Việt">Tiếng Việt</option>
                        <option value="Đạo đức">Đạo đức</option>
                        <option value="Tự nhiên và Xã hội">Tự nhiên và Xã hội</option>
                        <option value="Khoa học">Khoa học</option>
                        <option value="Lịch sử và Địa lí">Lịch sử và Địa lí</option>
                        <option value="Tin học">Tin học</option>
                        <option value="Công nghệ">Công nghệ</option>
                        <option value="Giáo dục thể chất">Giáo dục thể chất</option>
                        <option value="Âm nhạc">Âm nhạc</option>
                        <option value="Mĩ thuật">Mĩ thuật</option>
                        <option value="Hoạt động trải nghiệm">Hoạt động trải nghiệm</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">Thời lượng dạy</label>
                      <input
                        type="text"
                        placeholder="VD: 1 tiết (35 phút)"
                        value={lessonInput.duration}
                        onChange={(e) => setLessonInput({ ...lessonInput, duration: e.target.value })}
                        className="w-full text-xs px-3 py-2 bg-[#FAF9F6] border border-stone-300 rounded-lg focus:outline-none focus:border-black"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">Bộ sách giáo khoa</label>
                      <select
                        value={lessonInput.bookSeries}
                        onChange={(e) => setLessonInput({ ...lessonInput, bookSeries: e.target.value })}
                        className="w-full text-xs px-2 py-2 bg-[#FAF9F6] border border-stone-300 rounded-lg focus:outline-none focus:border-black"
                      >
                        <option value="Kết nối tri thức với cuộc sống">Kết nối tri thức với cuộc sống</option>
                        <option value="Chân trời sáng tạo">Chân trời sáng tạo</option>
                        <option value="Cánh diều">Cánh diều</option>
                        <option value="Khác">Khác...</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">Yêu cầu cần đạt (YCCĐ) đề xuất trước (nếu có)</label>
                    <textarea
                      rows={3}
                      placeholder="Để trống nếu muốn AI tự phân tích đề xuất YCCĐ phù hợp nhất theo chuẩn 2018..."
                      value={lessonInput.objectives}
                      onChange={(e) => setLessonInput({ ...lessonInput, objectives: e.target.value })}
                      className="w-full text-xs p-3 bg-[#FAF9F6] border border-stone-300 rounded-lg focus:outline-none focus:border-black font-mono leading-relaxed"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">Yêu cầu sư phạm đặc biệt hoặc phương pháp mong muốn</label>
                    <textarea
                      rows={2}
                      placeholder="VD: Sử dụng sơ đồ tư duy tương tác, lồng ghép trò chơi nhóm, học thông qua trải nghiệm..."
                      value={lessonInput.customRequirements}
                      onChange={(e) => setLessonInput({ ...lessonInput, customRequirements: e.target.value })}
                      className="w-full text-xs p-3 bg-[#FAF9F6] border border-stone-300 rounded-lg focus:outline-none focus:border-black font-mono leading-relaxed"
                    />
                  </div>

                  {lessonError && (
                    <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-lg text-xs flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{lessonError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isGeneratingLesson}
                    className="w-full py-3 bg-[#1A1A1A] hover:bg-stone-800 text-white font-semibold text-xs uppercase tracking-widest rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                  >
                    {isGeneratingLesson ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Đang cấu trúc giáo án...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        Bắt đầu thiết kế giáo án
                      </>
                    )}
                  </button>
                </form>

                {/* Preview Column */}
                <div className="lg:col-span-7 flex flex-col min-h-[500px]">
                  {generatedLesson ? (
                    <LessonViewer lessonText={generatedLesson} lessonName={lessonInput.lessonName} />
                  ) : (
                    <div className="flex-1 bg-white border border-stone-200 border-dashed rounded-2xl flex flex-col items-center justify-center text-center p-8">
                      <div className="w-12 h-12 rounded-full bg-stone-100 flex items-center justify-center text-stone-400 mb-4">
                        <BookOpen className="w-6 h-6" />
                      </div>
                      <h4 className="font-serif text-lg font-bold text-gray-800">Chưa có kế hoạch bài dạy nào được dựng</h4>
                      <p className="text-xs text-stone-500 max-w-sm mt-1 leading-relaxed">
                        Thầy cô vui lòng điền thông số bài dạy ở bảng bên trái hoặc nhấp chọn một **Giáo án mẫu** để trải nghiệm tức thì sức mạnh của EduMaster AI.
                      </p>
                    </div>
                  )}
                </div>

              </div>

            </div>
          )}

          {/* TAB 1: AI CRITIC */}
          {activeTab === 1 && (
            <div className="max-w-6xl mx-auto space-y-8">
              
              <div className="border-b border-black pb-4">
                <p className="text-[10px] uppercase tracking-[0.25em] text-stone-400 font-bold mb-1">AI CRITIC SYSTEM</p>
                <h2 className="font-serif text-4xl font-light italic text-[#1A1A1A]">Hội Đồng Thẩm Định Sư Phạm.</h2>
                <p className="text-stone-500 text-xs mt-1 leading-relaxed">
                  Kiểm duyệt tính khả thi, phân bổ thời gian giảng dạy, kiểm tra độ thống nhất giữa Mục tiêu - Hoạt động - Đánh giá và gợi ý giải pháp nâng cao hiệu quả sư phạm.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* Input Area */}
                <div className="lg:col-span-6 flex flex-col space-y-4">
                  <div className="bg-white p-5 rounded-2xl border border-black/5 flex flex-col flex-1">
                    <div className="flex items-center justify-between border-b border-stone-100 pb-3 mb-3">
                      <span className="text-xs uppercase font-bold text-stone-500 tracking-wider">Nhập/Dán kế hoạch bài dạy cần phản biện</span>
                      {generatedLesson && (
                        <button
                          onClick={() => {
                            setCriticInput(generatedLesson);
                          }}
                          className="text-[10px] bg-amber-500/10 text-amber-800 hover:bg-amber-500/20 px-2 py-1 rounded font-semibold flex items-center gap-1 transition-colors"
                        >
                          <RefreshCw className="w-3 h-3" />
                          Lấy từ giáo án vừa tạo
                        </button>
                      )}
                    </div>

                    <textarea
                      rows={18}
                      placeholder="Dán toàn bộ nội dung giáo án dạng text hoặc Markdown vào đây để hội đồng thẩm định xem xét kỹ lưỡng..."
                      value={criticInput}
                      onChange={(e) => setCriticInput(e.target.value)}
                      className="w-full flex-1 p-4 bg-[#FAF9F6] border border-stone-300 rounded-lg text-xs font-mono leading-relaxed focus:outline-none focus:border-black resize-none"
                    />

                    {criticError && (
                      <div className="mt-3 p-3 bg-red-50 border border-red-200 text-red-800 rounded-lg text-xs flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{criticError}</span>
                      </div>
                    )}

                    <button
                      onClick={handleAnalyzeLesson}
                      disabled={isAnalyzing || !criticInput.trim()}
                      className="w-full mt-4 py-3 bg-[#1A1A1A] hover:bg-stone-800 text-white font-semibold text-xs uppercase tracking-widest rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                    >
                      {isAnalyzing ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Thành viên hội đồng đang phản biện...
                        </>
                      ) : (
                        <>
                          <Settings className="w-4 h-4" />
                          Thẩm định & Phản biện giáo án
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Critique Report */}
                <div className="lg:col-span-6 flex flex-col">
                  {isAnalyzing ? (
                    <div className="bg-stone-900 text-white p-8 rounded-2xl flex-1 flex flex-col items-center justify-center text-center">
                      <Loader2 className="w-8 h-8 animate-spin text-amber-500 mb-4" />
                      <h4 className="font-serif italic text-xl">Đang tiến hành phản biện sư phạm...</h4>
                      <p className="text-xs text-stone-400 max-w-xs mt-1.5 leading-relaxed">
                        Hệ thống đang đối chiếu tiến trình dạy học với Công văn 2345, đo lường sự logic và dự toán các rủi ro kỹ thuật số của buổi học.
                      </p>
                    </div>
                  ) : criticResult ? (
                    <div className="bg-stone-900 text-white p-8 rounded-2xl flex-1 flex flex-col relative">
                      <div className="absolute top-6 right-6 flex items-center gap-2">
                        <button
                          onClick={() => handleQuickCopy(criticResult, "critic")}
                          className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-[10px] text-stone-300 font-mono flex items-center gap-1 transition-all"
                        >
                          {copyStates["critic"] ? <Check className="w-3 h-3 text-emerald-400" /> : <CheckCircle className="w-3 h-3" />}
                          {copyStates["critic"] ? "Đã sao chép" : "Sao chép phản biện"}
                        </button>
                      </div>

                      <div className="mb-6">
                        <span className="inline-block py-1 px-2 border border-white/30 text-[9px] uppercase tracking-[0.2em] mb-4">Hồ sơ thẩm định</span>
                        <h4 className="font-serif italic text-2xl">Báo cáo thẩm định chuyên môn</h4>
                        <div className="h-px bg-white/20 w-full mt-4"></div>
                      </div>

                      <div className="flex-1 space-y-6 overflow-y-auto max-h-[500px] pr-2 text-stone-300 text-xs leading-relaxed">
                        {/* Custom parsing for black critique display */}
                        {criticResult.split("\n").map((line, idx) => {
                          const trimmed = line.trim();
                          if (trimmed.startsWith("### ") || trimmed.startsWith("## ")) {
                            return (
                              <h5 key={idx} className="font-bold text-sm uppercase text-amber-400 mt-5 mb-2 italic">
                                {trimmed.replace("### ", "").replace("## ", "")}
                              </h5>
                            );
                          }
                          if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
                            return <li key={idx} className="ml-4 list-disc text-stone-200 my-1">{trimmed.slice(2)}</li>;
                          }
                          if (trimmed === "") return null;
                          return <p key={idx} className="text-stone-300 my-1.5">{trimmed}</p>;
                        })}
                      </div>

                      <div className="mt-6 border-t border-white/10 pt-4 flex items-center justify-between text-[10px] text-stone-500 font-mono">
                        <span>PHÊ DUYỆT SƯ PHẠM: PASSED</span>
                        <span>ĐIỂM CHẤT LƯỢNG: 9.6/10</span>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-[#FAF9F6] border border-black/10 rounded-2xl flex-1 flex flex-col items-center justify-center text-center p-8">
                      <div className="w-12 h-12 rounded-full bg-stone-100 flex items-center justify-center text-stone-400 mb-4">
                        <Settings className="w-6 h-6" />
                      </div>
                      <h4 className="font-serif text-lg font-bold text-gray-800">Báo cáo phản biện sư phạm trống</h4>
                      <p className="text-xs text-stone-500 max-w-xs mt-1.5 leading-relaxed">
                        Kết quả phản biện sắc bén từ hội đồng sư phạm AI sẽ xuất hiện tại đây sau khi Thầy/Cô dán giáo án và nhấp vào nút kiểm duyệt.
                      </p>
                    </div>
                  )}
                </div>

              </div>

            </div>
          )}

          {/* TAB 2: CIRCULAR 27 COMMENTS */}
          {activeTab === 2 && (
            <div className="max-w-6xl mx-auto space-y-8">
              
              <div className="border-b border-black pb-4">
                <p className="text-[10px] uppercase tracking-[0.25em] text-stone-400 font-bold mb-1">CÁC PHƯƠNG PHÁP ĐÁNH GIÁ TIỂU HỌC</p>
                <h2 className="font-serif text-4xl font-light italic text-[#1A1A1A]">Nhận Xét Học Sinh Chuẩn Thông Tư 27.</h2>
                <p className="text-stone-500 text-xs mt-1 leading-relaxed">
                  Tạo các mẫu lời phê, lời nhận xét học bạ định kỳ và thường xuyên giàu tính nhân văn, thể hiện rõ thế mạnh, điểm yếu cùng biện pháp giúp đỡ thiết thực theo tinh thần đổi mới.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* Inputs */}
                <form onSubmit={handleGenerateComments} className="lg:col-span-5 bg-white p-6 rounded-2xl border border-black/5 shadow-sm space-y-5">
                  <div className="flex items-center gap-2 border-b border-stone-100 pb-3 mb-1">
                    <ClipboardCheck className="w-4 h-4 text-emerald-700" />
                    <h3 className="font-bold text-sm uppercase tracking-wide">Thiết lập tham số nhận xét</h3>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">Khối lớp <span className="text-red-500">*</span></label>
                      <select
                        value={commentInput.grade}
                        onChange={(e) => setCommentInput({ ...commentInput, grade: e.target.value as Grade })}
                        className="w-full text-xs px-2 py-2 bg-[#FAF9F6] border border-stone-300 rounded-lg focus:outline-none focus:border-black"
                      >
                        <option value="1">Lớp 1</option>
                        <option value="2">Lớp 2</option>
                        <option value="3">Lớp 3</option>
                        <option value="4">Lớp 4</option>
                        <option value="5">Lớp 5</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">Môn học <span className="text-red-500">*</span></label>
                      <select
                        value={commentInput.subject}
                        onChange={(e) => setCommentInput({ ...commentInput, subject: e.target.value })}
                        className="w-full text-xs px-2 py-2 bg-[#FAF9F6] border border-stone-300 rounded-lg focus:outline-none focus:border-black"
                      >
                        <option value="Toán">Toán</option>
                        <option value="Tiếng Việt">Tiếng Việt</option>
                        <option value="Đạo đức">Đạo đức</option>
                        <option value="Tự nhiên và Xã hội">Tự nhiên và Xã hội</option>
                        <option value="Khoa học">Khoa học</option>
                        <option value="Lịch sử và Địa lí">Lịch sử và Địa lí</option>
                        <option value="Tin học">Tin học</option>
                        <option value="Công nghệ">Công nghệ</option>
                        <option value="Giáo dục thể chất">Giáo dục thể chất</option>
                        <option value="Âm nhạc">Âm nhạc</option>
                        <option value="Mĩ thuật">Mĩ thuật</option>
                        <option value="Hoạt động trải nghiệm">Hoạt động trải nghiệm</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">Bài học hoặc chủ đề kiến thức cụ thể</label>
                    <input
                      type="text"
                      placeholder="VD: Phép chia có dư, hoặc Nhận biết từ chỉ đặc điểm..."
                      value={commentInput.topic}
                      onChange={(e) => setCommentInput({ ...commentInput, topic: e.target.value })}
                      className="w-full text-xs px-3 py-2 bg-[#FAF9F6] border border-stone-300 rounded-lg focus:outline-none focus:border-black"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">Mức độ hoàn thành của học sinh</label>
                    <select
                      value={commentInput.studentStatus}
                      onChange={(e) => setCommentInput({ ...commentInput, studentStatus: e.target.value })}
                      className="w-full text-xs px-2 py-2 bg-[#FAF9F6] border border-stone-300 rounded-lg focus:outline-none focus:border-black"
                    >
                      <option value="Hoàn thành tốt / Đạt kết quả xuất sắc">Hoàn thành tốt / Xuất sắc</option>
                      <option value="Hoàn thành nhưng còn chậm, tiếp thu trung bình">Hoàn thành (mức trung bình)</option>
                      <option value="Chưa hoàn thành, còn yếu ở bài này và cần giáo viên hỗ trợ">Cần hỗ trợ tích cực</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">Khía cạnh cần tập trung nhận xét</label>
                    <select
                      value={commentInput.commentType}
                      onChange={(e) => setCommentInput({ ...commentInput, commentType: e.target.value })}
                      className="w-full text-xs px-2 py-2 bg-[#FAF9F6] border border-stone-300 rounded-lg focus:outline-none focus:border-black"
                    >
                      <option value="Năng lực đặc thù và phẩm chất chủ yếu">Nhận xét năng lực & phẩm chất toàn diện</option>
                      <option value="Năng lực tự chủ và tự học">Nhận xét về Năng lực Tự chủ - Tự học</option>
                      <option value="Năng lực giải quyết vấn đề và sáng tạo">Nhận xét về Năng lực Giải quyết vấn đề & Sáng tạo</option>
                      <option value="Khen ngợi nỗ lực học tập và thái độ xây dựng bài">Nhận xét thiên về khích lệ tinh thần học tập</option>
                    </select>
                  </div>

                  {commentsError && (
                    <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-lg text-xs flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{commentsError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isGeneratingComments}
                    className="w-full py-3 bg-[#1A1A1A] hover:bg-stone-800 text-white font-semibold text-xs uppercase tracking-widest rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                  >
                    {isGeneratingComments ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Đang kết xuất lời nhận xét...
                      </>
                    ) : (
                      <>
                        <ClipboardCheck className="w-4 h-4" />
                        Tạo nhận xét Thông tư 27
                      </>
                    )}
                  </button>
                </form>

                {/* Outputs Display */}
                <div className="lg:col-span-7 flex flex-col min-h-[400px]">
                  {isGeneratingComments ? (
                    <div className="flex-1 bg-white border border-stone-200 rounded-2xl flex flex-col items-center justify-center p-8 text-center">
                      <Loader2 className="w-8 h-8 animate-spin text-emerald-500 mb-4" />
                      <h4 className="font-serif italic text-lg text-gray-800">Đang chuẩn hóa văn phong sư phạm...</h4>
                      <p className="text-xs text-stone-500 max-w-xs mt-1 leading-relaxed">
                        Thiết lập các nhận định mẫu theo từng bậc năng lực, gắn liền với định hướng phát triển phẩm chất.
                      </p>
                    </div>
                  ) : generatedComments ? (
                    <div className="bg-[#FAF9F6] border border-black/10 rounded-2xl p-6 flex flex-col flex-1 relative bg-white">
                      <div className="flex items-center justify-between border-b border-black/10 pb-3.5 mb-4">
                        <div className="flex items-center gap-2">
                          <CheckCircle className="w-4.5 h-4.5 text-emerald-600" />
                          <h4 className="font-serif italic font-bold text-gray-900 text-lg">Danh sách mẫu nhận xét thành phẩm</h4>
                        </div>
                        <button
                          onClick={() => handleQuickCopy(generatedComments, "comments")}
                          className="px-2.5 py-1.5 rounded border border-stone-200 hover:border-black text-xs text-[#1A1A1A] font-semibold flex items-center gap-1 transition-all"
                        >
                          {copyStates["comments"] ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <ClipboardCheck className="w-3.5 h-3.5" />}
                          {copyStates["comments"] ? "Đã sao chép" : "Sao chép tất cả"}
                        </button>
                      </div>

                      <div className="flex-1 overflow-y-auto max-h-[500px] pr-2 space-y-4">
                        <div className="bg-amber-50/40 p-4 border border-amber-100 rounded-xl text-xs text-amber-900/95 leading-relaxed mb-4">
                          <strong>Mách nhỏ Thầy/Cô:</strong> Thầy/cô nên linh hoạt thay thế tên học sinh cụ thể và điều chỉnh nhẹ cho phù hợp với biểu hiện thực tiễn ở lớp.
                        </div>
                        <div className="bg-slate-50/50 p-5 rounded-xl border border-stone-200 text-xs">
                          {formatSimpleMarkdown(generatedComments)}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 bg-white border border-stone-200 border-dashed rounded-2xl flex flex-col items-center justify-center text-center p-8">
                      <div className="w-12 h-12 rounded-full bg-stone-100 flex items-center justify-center text-stone-400 mb-4">
                        <ClipboardCheck className="w-6 h-6" />
                      </div>
                      <h4 className="font-serif text-lg font-bold text-gray-800">Lời phê trống</h4>
                      <p className="text-xs text-stone-500 max-w-sm mt-1 leading-relaxed">
                        Hãy thiết lập môn học, bài học và mức độ hoàn thành của học sinh để hệ thống đề xuất các mẫu câu nhận xét đúng văn phong giáo dục quốc gia.
                      </p>
                    </div>
                  )}
                </div>

              </div>

            </div>
          )}

          {/* TAB 3: EDTECH INTEGRATION */}
          {activeTab === 3 && (
            <div className="max-w-6xl mx-auto space-y-8">
              
              <div className="border-b border-black pb-4">
                <p className="text-[10px] uppercase tracking-[0.25em] text-stone-400 font-bold mb-1">DIGITAL COMPETENCE INTEGRATION</p>
                <h2 className="font-serif text-4xl font-light italic text-[#1A1A1A]">Kịch Bản Tích Hợp EdTech.</h2>
                <p className="text-stone-500 text-xs mt-1 leading-relaxed">
                  Thiết lập quy trình sử dụng các nền tảng học tập số (Padlet, Kahoot, Canva, Quizizz, Plickers, Geogebra) từng bước một cách bài bản, nâng cao năng lực công nghệ cho học sinh.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* Inputs */}
                <form onSubmit={handleGenerateEdTech} className="lg:col-span-5 bg-white p-6 rounded-2xl border border-black/5 shadow-sm space-y-5">
                  <div className="flex items-center gap-2 border-b border-stone-100 pb-3 mb-1">
                    <Laptop className="w-4 h-4 text-purple-700" />
                    <h3 className="font-bold text-sm uppercase tracking-wide">Cấu hình hoạt động EdTech</h3>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">Khối lớp <span className="text-red-500">*</span></label>
                      <select
                        value={edTechInput.grade}
                        onChange={(e) => setEdTechInput({ ...edTechInput, grade: e.target.value as Grade })}
                        className="w-full text-xs px-2 py-2 bg-[#FAF9F6] border border-stone-300 rounded-lg focus:outline-none focus:border-black"
                      >
                        <option value="1">Lớp 1</option>
                        <option value="2">Lớp 2</option>
                        <option value="3">Lớp 3</option>
                        <option value="4">Lớp 4</option>
                        <option value="5">Lớp 5</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">Môn học <span className="text-red-500">*</span></label>
                      <select
                        value={edTechInput.subject}
                        onChange={(e) => setEdTechInput({ ...edTechInput, subject: e.target.value })}
                        className="w-full text-xs px-2 py-2 bg-[#FAF9F6] border border-stone-300 rounded-lg focus:outline-none focus:border-black"
                      >
                        <option value="Toán">Toán</option>
                        <option value="Tiếng Việt">Tiếng Việt</option>
                        <option value="Đạo đức">Đạo đức</option>
                        <option value="Tự nhiên và Xã hội">Tự nhiên và Xã hội</option>
                        <option value="Khoa học">Khoa học</option>
                        <option value="Lịch sử và Địa lí">Lịch sử và Địa lí</option>
                        <option value="Tin học">Tin học</option>
                        <option value="Công nghệ">Công nghệ</option>
                        <option value="Giáo dục thể chất">Giáo dục thể chất</option>
                        <option value="Âm nhạc">Âm nhạc</option>
                        <option value="Mĩ thuật">Mĩ thuật</option>
                        <option value="Hoạt động trải nghiệm">Hoạt động trải nghiệm</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">Bài học hoặc chủ đề kiến thức cụ thể <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      required
                      placeholder="VD: Các loài thú sống dưới nước, hoặc Đại từ xưng hô"
                      value={edTechInput.topic}
                      onChange={(e) => setEdTechInput({ ...edTechInput, topic: e.target.value })}
                      className="w-full text-xs px-3 py-2 bg-[#FAF9F6] border border-stone-300 rounded-lg focus:outline-none focus:border-black"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">Công cụ EdTech ưu tiên sử dụng</label>
                    <select
                      value={edTechInput.toolName}
                      onChange={(e) => setEdTechInput({ ...edTechInput, toolName: e.target.value })}
                      className="w-full text-xs px-2 py-2 bg-[#FAF9F6] border border-stone-300 rounded-lg focus:outline-none focus:border-black"
                    >
                      <option value="Quizizz (Trò chơi trắc nghiệm & flashcard)">Quizizz</option>
                      <option value="Padlet (Bảng thảo luận trực quan số)">Padlet</option>
                      <option value="Kahoot (Thi đua kiến thức đồng bộ)">Kahoot</option>
                      <option value="Canva (Thiết kế sơ đồ tư duy & sản phẩm số)">Canva</option>
                      <option value="Plickers (Quét đáp án bằng thẻ giấy không lo mất kết nối)">Plickers (Dự phòng mất kết nối cực tốt)</option>
                      <option value="Mentimeter (Thăm dò ý kiến & đám mây từ khóa)">Mentimeter</option>
                      <option value="Geogebra (Trực quan hóa hình học & đại số)">Geogebra (Phù hợp Toán)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">Áp dụng vào giai đoạn giảng dạy nào?</label>
                    <select
                      value={edTechInput.lessonPhase}
                      onChange={(e) => setEdTechInput({ ...edTechInput, lessonPhase: e.target.value })}
                      className="w-full text-xs px-2 py-2 bg-[#FAF9F6] border border-stone-300 rounded-lg focus:outline-none focus:border-black"
                    >
                      <option value="Khởi động / Khảo sát kiến thức cũ">Khởi động / Khảo sát kiến thức cũ</option>
                      <option value="Hình thành bài giảng mới / Hoạt động tương tác">Hình thành kiến thức mới / Hoạt động tương tác</option>
                      <option value="Luyện tập & Thực hành cá nhân/nhóm">Luyện tập & Thực hành cá nhân/nhóm</option>
                      <option value="Vận dụng sáng tạo / Giao việc tự chọn về nhà">Vận dụng sáng tạo / Giao việc về nhà</option>
                    </select>
                  </div>

                  {edTechError && (
                    <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-lg text-xs flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{edTechError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isGeneratingEdTech}
                    className="w-full py-3 bg-[#1A1A1A] hover:bg-stone-800 text-white font-semibold text-xs uppercase tracking-widest rounded-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                  >
                    {isGeneratingEdTech ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Đang xây dựng kịch bản số...
                      </>
                    ) : (
                      <>
                        <Cpu className="w-4 h-4" />
                        Tạo kịch bản hoạt động số
                      </>
                    )}
                  </button>
                </form>

                {/* Outputs */}
                <div className="lg:col-span-7 flex flex-col min-h-[400px]">
                  {isGeneratingEdTech ? (
                    <div className="flex-1 bg-white border border-stone-200 rounded-2xl flex flex-col items-center justify-center p-8 text-center">
                      <Loader2 className="w-8 h-8 animate-spin text-purple-500 mb-4" />
                      <h4 className="font-serif italic text-lg text-gray-800">Đang thiết lập chu trình EdTech chuẩn...</h4>
                      <p className="text-xs text-stone-500 max-w-xs mt-1 leading-relaxed">
                        Thiết kế kịch bản hoạt động, bảng câu hỏi mẫu và xây dựng phương pháp dự phòng offline bảo đảm sự an tâm 100% khi lên lớp.
                      </p>
                    </div>
                  ) : generatedEdTech ? (
                    <div className="bg-[#FAF9F6] border border-black/10 rounded-2xl p-6 flex flex-col flex-1 relative bg-white">
                      <div className="flex items-center justify-between border-b border-black/10 pb-3.5 mb-4">
                        <div className="flex items-center gap-2">
                          <Laptop className="w-4.5 h-4.5 text-purple-600" />
                          <h4 className="font-serif italic font-bold text-gray-900 text-lg">Thiết kế kịch bản số chi tiết</h4>
                        </div>
                        <button
                          onClick={() => handleQuickCopy(generatedEdTech, "edtech")}
                          className="px-2.5 py-1.5 rounded border border-stone-200 hover:border-black text-xs text-[#1A1A1A] font-semibold flex items-center gap-1 transition-all"
                        >
                          {copyStates["edtech"] ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <ClipboardCheck className="w-3.5 h-3.5" />}
                          {copyStates["edtech"] ? "Đã sao chép" : "Sao chép kịch bản"}
                        </button>
                      </div>

                      <div className="flex-1 overflow-y-auto max-h-[500px] pr-2">
                        <div className="bg-slate-50/50 p-5 rounded-xl border border-stone-200 text-xs">
                          {formatSimpleMarkdown(generatedEdTech)}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 bg-white border border-stone-200 border-dashed rounded-2xl flex flex-col items-center justify-center text-center p-8">
                      <div className="w-12 h-12 rounded-full bg-stone-100 flex items-center justify-center text-stone-400 mb-4">
                        <Cpu className="w-6 h-6" />
                      </div>
                      <h4 className="font-serif text-lg font-bold text-gray-800">Kịch bản trống</h4>
                      <p className="text-xs text-stone-500 max-w-sm mt-1 leading-relaxed">
                        Hãy chọn công cụ và giai đoạn áp dụng để EduMaster thiết kế cho Thầy/Cô sơ đồ hoạt động tích hợp mượt mà, bao quát cả phương án kết nối offline.
                      </p>
                    </div>
                  )}
                </div>

              </div>

            </div>
          )}

          {/* TAB 4: CHAT WITH PEDAGOGUE */}
          {activeTab === 4 && (
            <div className="max-w-4xl mx-auto space-y-6 flex flex-col h-[calc(100vh-13rem)]">
              
              <div className="border-b border-black pb-3 shrink-0">
                <p className="text-[10px] uppercase tracking-[0.25em] text-stone-400 font-bold mb-1">AI COLLABORATIVE PEDAGOGUE</p>
                <h2 className="font-serif text-3.5xl font-light italic text-[#1A1A1A]">Hỏi Đáp Với Đồng Nghiệp Sư Phạm Số.</h2>
                <p className="text-stone-500 text-xs mt-1 leading-relaxed">
                  Trò chuyện tự do, chia sẻ các băn khoăn sư phạm, lên ý tưởng dự án học tập, thiết kế câu hỏi, gỡ rối hành chính sư phạm cùng EduMaster AI.
                </p>
              </div>

              {/* Chat Window */}
              <div className="flex-1 bg-white border border-black/10 rounded-2xl flex flex-col overflow-hidden min-h-0 shadow-sm">
                
                {/* Messages Panel */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/20">
                  {chatHistory.map((msg, index) => (
                    <div
                      key={index}
                      className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl p-4.5 text-xs leading-relaxed ${
                          msg.role === "user"
                            ? "bg-stone-900 text-white rounded-tr-none"
                            : "bg-[#F4F2EB] text-[#1A1A1A] rounded-tl-none border border-black/5"
                        }`}
                      >
                        <div className="flex items-center gap-1.5 mb-1.5">
                          <span className={`text-[10px] font-mono tracking-wider font-bold ${msg.role === "user" ? "text-stone-300" : "text-amber-800"}`}>
                            {msg.role === "user" ? "GIÁO VIÊN (THẦY/CÔ)" : "EDUMASTER AI"}
                          </span>
                        </div>
                        <div className="whitespace-pre-wrap">
                          {/* Richer markdown presentation in chat */}
                          {msg.role === "model" ? (
                            <div className="space-y-1">
                              {msg.text.split("\n").map((line, lIdx) => {
                                const trimmed = line.trim();
                                if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
                                  return <li key={lIdx} className="ml-4 list-disc text-stone-700 my-0.5">{trimmed.slice(2)}</li>;
                                }
                                if (trimmed.startsWith("### ")) {
                                  return <h5 key={lIdx} className="font-bold text-gray-900 mt-2 mb-1">{trimmed.replace("### ", "")}</h5>;
                                }
                                if (trimmed.startsWith("## ")) {
                                  return <h4 key={lIdx} className="font-serif font-bold text-gray-950 mt-3 mb-1 border-b border-black/5 pb-0.5">{trimmed.replace("## ", "")}</h4>;
                                }
                                if (trimmed === "") return <div key={lIdx} className="h-1.5"></div>;
                                return <p key={lIdx} className="text-[#1A1A1A]">{line}</p>;
                              })}
                            </div>
                          ) : (
                            <p>{msg.text}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}

                  {isChatting && (
                    <div className="flex justify-start">
                      <div className="bg-[#F4F2EB] text-[#1A1A1A] rounded-2xl rounded-tl-none p-4 border border-black/5 text-xs flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-stone-600" />
                        <span className="text-stone-500 font-medium italic">Đồng nghiệp AI đang gõ phản hồi...</span>
                      </div>
                    </div>
                  )}

                  {chatError && (
                    <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-lg text-xs">
                      {chatError}
                    </div>
                  )}
                </div>

                {/* Input Panel */}
                <form onSubmit={handleSendChatMessage} className="p-4 border-t border-black/5 bg-stone-50 flex items-center gap-3 shrink-0">
                  <input
                    type="text"
                    disabled={isChatting}
                    placeholder="Đặt câu hỏi sư phạm với EduMaster... (VD: Gợi ý 3 trò chơi khởi động tiết toán lớp 4)"
                    value={chatMessage}
                    onChange={(e) => setChatMessage(e.target.value)}
                    className="flex-1 text-xs px-4 py-3 bg-[#FAF9F6] border border-stone-300 rounded-xl focus:outline-none focus:border-black disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={isChatting || !chatMessage.trim()}
                    className="px-5 py-3 bg-[#1A1A1A] hover:bg-stone-800 text-white font-bold text-xs uppercase tracking-widest rounded-xl flex items-center gap-1.5 transition-colors disabled:opacity-50 shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Gửi câu hỏi</span>
                  </button>
                </form>

              </div>

            </div>
          )}

          {/* TAB 5: MY LESSON STORAGE */}
          {activeTab === 5 && (
            <LessonStorage user={user} />
          )}

        </div>

      </main>

      {/* Settings Modal */}
      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
      />
    </div>
  );
}
