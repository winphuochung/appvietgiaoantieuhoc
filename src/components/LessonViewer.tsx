import React, { useState } from "react";
import { BookOpen, Calendar, Cpu, ClipboardCheck, MessageSquarePlus, Copy, Check, ChevronDown, ChevronRight, FileText, Sparkles, BookOpenText, Download, Save, Loader2 } from "lucide-react";
import { db, addDoc, collection, serverTimestamp } from "../lib/firebase";

interface LessonViewerProps {
  content?: string; // fallback if passed as content
  lessonText?: string;
  lessonName?: string;
  lessonInfo?: any;
  user?: any;
}

export default function LessonViewer({ content, lessonText, lessonName, lessonInfo, user }: LessonViewerProps) {
  const actualLessonText = lessonText || content || "";
  const actualLessonName = lessonName || lessonInfo?.lessonName || "Kế hoạch bài dạy";
  
  const [activeTab, setActiveTab] = useState<number>(0);
  const [copied, setCopied] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    "hd1": true,
    "hd2": true,
    "hd3": true,
    "hd4": true,
  });

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(actualLessonText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Không thể copy văn bản:", err);
    }
  };

  const handleSaveToFirebase = async () => {
    if (!user) {
      alert("Vui lòng đăng nhập để sử dụng tính năng lưu giáo án!");
      return;
    }
    
    setIsSaving(true);
    try {
      await addDoc(collection(db, "lessonPlans"), {
        userId: user.uid,
        lessonName: actualLessonName,
        subject: lessonInfo?.subject || "Khác",
        grade: lessonInfo?.grade || "N/A",
        lessonText: actualLessonText,
        createdAt: serverTimestamp()
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error("Lỗi lưu giáo án: ", err);
      alert("Không thể lưu giáo án, vui lòng thử lại sau.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportPptx = async () => {
    try {
      const PptxGenJS = (await import("pptxgenjs")).default;
      const pres = new PptxGenJS();
      
      let slide = pres.addSlide();
      slide.addText(actualLessonName, { x: 1, y: 2, w: 8, h: 1, fontSize: 32, bold: true, align: "center", color: "363636" });
      slide.addText("EduMaster AI - Khởi tạo tự động", { x: 1, y: 3.5, w: 8, h: 1, fontSize: 16, align: "center", color: "666666" });

      const parts = [
        { title: "Thông tin chung", content: parsed.part1 },
        { title: "Tiến trình dạy học", content: parsed.part2 },
        { title: "Góc Công nghệ", content: parsed.part3 },
        { title: "Hướng dẫn đánh giá", content: parsed.part4 },
      ];

      parts.forEach(part => {
        if (!part.content || part.content.trim() === "") return;
        
        const lines = part.content.split("\n");
        let currentSlide = pres.addSlide();
        currentSlide.addText(part.title, { x: 0.5, y: 0.5, w: 9, h: 0.5, fontSize: 24, bold: true, color: "0066cc" });
        
        let slideContent = "";
        
        lines.forEach(line => {
           let cleanLine = line.replace(/\*\*/g, "").replace(/#/g, "").trim();
           if (cleanLine.startsWith("- ") || cleanLine.startsWith("* ")) {
               cleanLine = "• " + cleanLine.substring(2);
           }
           
           if (line.trim().startsWith("## ") || line.trim().startsWith("### ")) {
              if (slideContent.length > 400) {
                 currentSlide.addText(slideContent, { x: 0.5, y: 1.2, w: 9, h: 4, fontSize: 14, color: "333333", valign: "top" });
                 currentSlide = pres.addSlide();
                 currentSlide.addText(part.title + " (tiếp theo)", { x: 0.5, y: 0.5, w: 9, h: 0.5, fontSize: 24, bold: true, color: "0066cc" });
                 slideContent = "";
              }
              slideContent += "\n" + cleanLine + "\n";
           } else if (cleanLine !== "") {
              slideContent += cleanLine + "\n";
           }
        });
        
        if (slideContent.trim()) {
           currentSlide.addText(slideContent, { x: 0.5, y: 1.2, w: 9, h: 4, fontSize: 14, color: "333333", valign: "top" });
        }
      });

      pres.writeFile({ fileName: `${actualLessonName.replace(/[^a-zA-Z0-9]/gi, '_')}.pptx` });
    } catch (err) {
      console.error("Lỗi khi xuất PPTX:", err);
      alert("Đã xảy ra lỗi khi tạo PowerPoint. Vui lòng kiểm tra kết nối hoặc thử lại sau.");
    }
  };

  const toggleSection = (id: string) => {
    setExpandedSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Helper to split the lesson text into parts
  const parseSections = (text: string) => {
    const defaultParts = {
      part1: "",
      part2: "",
      part3: "",
      part4: "",
      part5: "",
    };

    if (!text) return defaultParts;

    // Detect section markers
    const regex1 = /(?:PHẦN|Phần)\s*(?:1|I)\s*[:\-\.]/i;
    const regex2 = /(?:PHẦN|Phần)\s*(?:2|II)\s*[:\-\.]/i;
    const regex3 = /(?:PHẦN|Phần)\s*(?:3|III)\s*[:\-\.]/i;
    const regex4 = /(?:PHẦN|Phần)\s*(?:4|IV)\s*[:\-\.]/i;
    const regex5 = /(?:PHẦN|Phần)\s*(?:5|V)\s*[:\-\.]/i;

    const lines = text.split("\n");
    let currentPart = 0;
    
    const parts = {
      part1: [] as string[],
      part2: [] as string[],
      part3: [] as string[],
      part4: [] as string[],
      part5: [] as string[],
      intro: [] as string[], // Anything before Part 1
    };

    for (const line of lines) {
      if (regex1.test(line)) {
        currentPart = 1;
      } else if (regex2.test(line)) {
        currentPart = 2;
      } else if (regex3.test(line)) {
        currentPart = 3;
      } else if (regex4.test(line)) {
        currentPart = 4;
      } else if (regex5.test(line)) {
        currentPart = 5;
      }

      if (currentPart === 0) {
        parts.intro.push(line);
      } else if (currentPart === 1) {
        parts.part1.push(line);
      } else if (currentPart === 2) {
        parts.part2.push(line);
      } else if (currentPart === 3) {
        parts.part3.push(line);
      } else if (currentPart === 4) {
        parts.part4.push(line);
      } else if (currentPart === 5) {
        parts.part5.push(line);
      }
    }

    return {
      part1: parts.part1.join("\n") || parts.intro.join("\n"), // fallback if no markers
      part2: parts.part2.join("\n"),
      part3: parts.part3.join("\n"),
      part4: parts.part4.join("\n"),
      part5: parts.part5.join("\n"),
    };
  };

  const parsed = parseSections(actualLessonText);

  // Simple Markdown line formatter
  const renderFormattedMarkdown = (markdownText: string) => {
    if (!markdownText) return <p className="text-gray-400 italic">Nội dung đang được cập nhật...</p>;

    const lines = markdownText.split("\n");
    let inList = false;
    let listItems: React.ReactNode[] = [];
    const elements: React.ReactNode[] = [];

    const flushList = (key: number) => {
      if (listItems.length > 0) {
        elements.push(
          <ul key={`ul-${key}`} className="list-disc pl-6 space-y-1.5 my-3 text-gray-700 leading-relaxed">
            {listItems}
          </ul>
        );
        listItems = [];
        inList = false;
      }
    };

    // Helper to render inline formatting like bolding
    const renderInlineText = (text: string) => {
      const parts = text.split(/(\*\*.*?\*\*)/);
      return parts.map((part, idx) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return (
            <strong key={idx} className="font-semibold text-gray-900">
              {part.slice(2, -2)}
            </strong>
          );
        }
        return part;
      });
    };

    lines.forEach((line, index) => {
      const trimmed = line.trim();

      // Table line checking
      if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
        flushList(index);
        // It's a table row
        const cells = trimmed.split("|").map(c => c.trim()).filter((_, i, arr) => i > 0 && i < arr.length - 1);
        const isHeader = line.includes("---") || index === 0 || (lines[index + 1] && lines[index + 1].includes("---"));
        
        if (line.includes("---")) {
          // ignore separator rows
          return;
        }

        elements.push(
          <div key={`table-row-${index}`} className={`flex border-b border-gray-100 py-2.5 px-4 ${isHeader ? 'bg-gray-50/70 font-semibold text-gray-800' : 'text-gray-600 hover:bg-gray-50/30'}`}>
            {cells.map((cell, cIdx) => (
              <div key={cIdx} className="flex-1 text-sm leading-relaxed">
                {renderInlineText(cell)}
              </div>
            ))}
          </div>
        );
        return;
      }

      // Check headings
      if (trimmed.startsWith("### ")) {
        flushList(index);
        elements.push(
          <h4 key={index} className="text-base font-semibold text-sky-900 mt-5 mb-2 flex items-center gap-2">
            <span className="w-1.5 h-4 bg-sky-500 rounded-full"></span>
            {renderInlineText(trimmed.slice(4))}
          </h4>
        );
      } else if (trimmed.startsWith("## ")) {
        flushList(index);
        elements.push(
          <h3 key={index} className="text-lg font-bold text-gray-900 mt-6 mb-3 border-b border-gray-100 pb-1">
            {renderInlineText(trimmed.slice(3))}
          </h3>
        );
      } else if (trimmed.startsWith("# ")) {
        flushList(index);
        elements.push(
          <h2 key={index} className="text-xl font-bold text-gray-900 mt-8 mb-4">
            {renderInlineText(trimmed.slice(2))}
          </h2>
        );
      } else if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
        inList = true;
        listItems.push(
          <li key={`li-${index}`} className="text-gray-700 leading-relaxed text-sm">
            {renderInlineText(trimmed.slice(2))}
          </li>
        );
      } else if (trimmed.startsWith("> ")) {
        flushList(index);
        elements.push(
          <blockquote key={index} className="border-l-4 border-amber-400 bg-amber-50/50 p-4 my-4 rounded-r-lg text-sm text-amber-900 italic leading-relaxed">
            {renderInlineText(trimmed.slice(2))}
          </blockquote>
        );
      } else if (trimmed === "") {
        flushList(index);
      } else {
        flushList(index);
        elements.push(
          <p key={index} className="text-gray-700 leading-relaxed text-sm my-2">
            {renderInlineText(trimmed)}
          </p>
        );
      }
    });

    // Make sure we clear any open lists at the end
    flushList(lines.length);

    return <div className="space-y-1">{elements}</div>;
  };

  const tabs = [
    {
      id: 0,
      title: "Thông tin chung",
      icon: BookOpen,
      color: "border-sky-500 text-sky-600 bg-sky-50/40",
      content: parsed.part1,
    },
    {
      id: 1,
      title: "Tiến trình dạy học",
      icon: Calendar,
      color: "border-emerald-500 text-emerald-600 bg-emerald-50/40",
      content: parsed.part2,
    },
    {
      id: 2,
      title: "Góc Công nghệ",
      icon: Cpu,
      color: "border-purple-500 text-purple-600 bg-purple-50/40",
      content: parsed.part3,
    },
    {
      id: 3,
      title: "Hướng dẫn đánh giá",
      icon: ClipboardCheck,
      color: "border-blue-500 text-blue-600 bg-blue-50/40",
      content: parsed.part4,
    },
    {
      id: 4,
      title: "Phản biện sư phạm",
      icon: MessageSquarePlus,
      color: "border-amber-500 text-amber-600 bg-amber-50/40",
      content: parsed.part5,
    },
  ];

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden" id="lesson-viewer-panel">
      {/* Header bar */}
      <div className="bg-slate-50 border-b border-gray-100 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-sky-500/10 text-sky-600 rounded-lg">
            <BookOpenText className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-semibold text-sky-600 uppercase tracking-wider">Hồ sơ Kế hoạch bài dạy</span>
            <h3 className="text-base font-bold text-gray-900 mt-0.5 truncate max-w-md">{actualLessonName}</h3>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {user && (
            <button
              onClick={handleSaveToFirebase}
              disabled={isSaving}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                saveSuccess
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-amber-100 text-amber-700 hover:bg-amber-200"
              }`}
              title="Lưu vào Kho giáo án của tôi"
            >
              {isSaving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : saveSuccess ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              {saveSuccess ? 'Đã lưu vào kho' : 'Lưu vào Kho'}
            </button>
          )}
          <button
            onClick={handleExportPptx}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all bg-sky-500 text-white shadow-sm hover:bg-sky-600 active:scale-95"
            title="Tải xuống giáo án dạng PowerPoint"
          >
            <Download className="w-3.5 h-3.5" />
            Tải PPTX
          </button>
          <button
            onClick={handleCopy}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
              copied
                ? "bg-emerald-500 text-white shadow-sm shadow-emerald-200"
                : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 active:scale-95"
            }`}
            title="Sao chép toàn bộ giáo án dạng Markdown"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5" />
                Đã sao chép
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Sao chép Markdown
              </>
            )}
          </button>
        </div>
      </div>

      {/* Tabs navigation */}
      <div className="flex border-b border-gray-100 overflow-x-auto scrollbar-none bg-gray-50/40 px-3">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3.5 border-b-2 font-medium text-xs whitespace-nowrap transition-all outline-none ${
                isActive
                  ? "border-sky-600 text-sky-600 bg-white"
                  : "border-transparent text-gray-500 hover:text-gray-800 hover:border-gray-200"
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.title}
            </button>
          );
        })}
        <button
          onClick={() => setActiveTab(5)}
          className={`flex items-center gap-2 px-4 py-3.5 border-b-2 font-medium text-xs whitespace-nowrap transition-all outline-none ${
            activeTab === 5
              ? "border-sky-600 text-sky-600 bg-white"
              : "border-transparent text-gray-500 hover:text-gray-800 hover:border-gray-200"
          }`}
        >
          <FileText className="w-4 h-4" />
          Xem toàn bộ (Markdown)
        </button>
      </div>

      {/* Tab content area */}
      <div className="p-6">
        {activeTab === 5 ? (
          <div>
            <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 font-mono text-xs text-gray-800 overflow-x-auto max-h-[550px] overflow-y-auto leading-relaxed">
              <pre className="whitespace-pre-wrap">{actualLessonText}</pre>
            </div>
          </div>
        ) : (
          <div className="prose max-w-none text-slate-800">
            {tabs[activeTab].content ? (
              <div className="space-y-4">
                {/* Specific layouts for certain sections */}
                {activeTab === 1 && (
                  <div className="mb-4 bg-sky-50/50 border border-sky-100/50 p-3.5 rounded-xl text-xs text-sky-800 flex items-start gap-2.5">
                    <Sparkles className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
                    <p>
                      Mẹo sư phạm: Tiến trình được chia theo Công văn 2345. Thầy/cô có thể bấm sao chép toàn bộ ở trên để dán vào Word vô cùng dễ dàng.
                    </p>
                  </div>
                )}
                <div className="bg-slate-50/30 p-5 rounded-2xl border border-slate-100/60 shadow-inner max-h-[550px] overflow-y-auto">
                  {renderFormattedMarkdown(tabs[activeTab].content)}
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-gray-400 italic">
                <p>Nội dung phần này chưa được tạo ra hoặc có cấu trúc khác.</p>
                <p className="text-xs mt-1">Hãy chuyển sang tab "Xem toàn bộ (Markdown)" để xem toàn vẹn tài liệu.</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer info banner */}
      <div className="bg-slate-50 border-t border-gray-100 px-6 py-3 flex items-center justify-between text-xs text-gray-500">
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
          <span>Phù hợp chuẩn chương trình GDPT 2018</span>
        </div>
        <span>EduMaster AI Giáo Án Chuẩn</span>
      </div>
    </div>
  );
}
