import React, { useState, useEffect } from "react";
import { Key, X, ExternalLink, Cpu, CheckCircle2, AlertCircle } from "lucide-react";
import { getApiKey, setApiKey, getSelectedModel, setSelectedModel } from "../lib/gemini";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const MODELS = [
  { id: "gemini-3-flash-preview", name: "Gemini 3 Flash", desc: "Tốc độ cực nhanh, phù hợp tác vụ hàng ngày." },
  { id: "gemini-3-pro-preview", name: "Gemini 3 Pro", desc: "Mô hình suy luận phức tạp, độ chính xác cao." },
  { id: "gemini-2.5-flash", name: "Gemini 2.5 Flash", desc: "Phiên bản ổn định, tốc độ phản hồi tốt." }
];

export default function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [selectedModel, setSelectedModelState] = useState("gemini-3-flash-preview");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setApiKeyInput(getApiKey() || "");
      setSelectedModelState(getSelectedModel());
      setError("");
      setSaved(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = () => {
    if (!apiKeyInput.trim()) {
      setError("Vui lòng nhập API Key để tiếp tục sử dụng ứng dụng.");
      return;
    }
    
    setApiKey(apiKeyInput.trim());
    setSelectedModel(selectedModel);
    setSaved(true);
    
    setTimeout(() => {
      onClose();
      setSaved(false);
    }, 1000);
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
      <div className="bg-white rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50">
          <div className="flex items-center gap-2">
            <Key className="w-5 h-5 text-sky-600" />
            <h2 className="text-lg font-bold text-gray-800 font-serif">Thiết lập AI & API Key</h2>
          </div>
          {getApiKey() && (
            <button onClick={onClose} className="p-1.5 hover:bg-gray-200 rounded-lg transition-colors">
              <X className="w-5 h-5 text-gray-500" />
            </button>
          )}
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-8">
          
          {/* API Key Section */}
          <section>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold text-sm uppercase tracking-wide text-gray-700">Google Gemini API Key <span className="text-red-500">*</span></h3>
              <a 
                href="https://aistudio.google.com/api-keys" 
                target="_blank" 
                rel="noreferrer"
                className="text-[11px] flex items-center gap-1 text-sky-600 hover:text-sky-800 font-medium"
              >
                Lấy API Key tại đây <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            
            <p className="text-xs text-gray-500 mb-3 leading-relaxed">
              Ứng dụng lưu API Key trực tiếp trên trình duyệt của bạn (Local Storage) để kết nối với Google AI. Chúng tôi không lưu trữ key của bạn trên bất kỳ máy chủ nào.
            </p>
            
            <input
              type="password"
              placeholder="Nhập API Key của bạn (Bắt đầu bằng AIza...)"
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-xl focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 text-sm font-mono"
            />
            
            {error && (
              <div className="mt-3 p-3 bg-red-50 text-red-700 text-xs rounded-lg flex items-start gap-2 border border-red-100">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </section>

          {/* Model Selection */}
          <section>
            <h3 className="font-semibold text-sm uppercase tracking-wide text-gray-700 mb-4">Lựa chọn Model AI</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {MODELS.map((model) => (
                <button
                  key={model.id}
                  onClick={() => setSelectedModelState(model.id)}
                  className={`text-left p-4 rounded-xl border-2 transition-all ${
                    selectedModel === model.id 
                      ? "border-sky-500 bg-sky-50/50 shadow-sm" 
                      : "border-gray-100 bg-white hover:border-gray-200"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className={`font-bold text-sm ${selectedModel === model.id ? "text-sky-800" : "text-gray-800"}`}>
                      {model.name}
                    </span>
                    {selectedModel === model.id && <CheckCircle2 className="w-4 h-4 text-sky-500" />}
                  </div>
                  <p className="text-[11px] text-gray-500 leading-relaxed">{model.desc}</p>
                </button>
              ))}
            </div>
            
            <p className="text-xs text-amber-700 bg-amber-50 p-3 rounded-lg border border-amber-100 mt-4 flex items-start gap-2">
              <Cpu className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                <strong>Cơ chế dự phòng (Fallback):</strong> Nếu model bạn chọn bị quá tải, hệ thống sẽ tự động thử lại bằng các model khác để đảm bảo tiến trình không bị gián đoạn.
              </span>
            </p>
          </section>

        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-100 bg-gray-50 flex items-center justify-end gap-3">
          {getApiKey() && (
            <button 
              onClick={onClose}
              className="px-5 py-2.5 text-sm font-semibold text-gray-600 hover:text-gray-900 transition-colors"
            >
              Hủy
            </button>
          )}
          <button 
            onClick={handleSave}
            className="px-6 py-2.5 bg-gray-900 hover:bg-black text-white text-sm font-semibold rounded-lg transition-colors flex items-center gap-2"
          >
            {saved ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                Đã lưu cài đặt
              </>
            ) : "Lưu & Tiếp tục"}
          </button>
        </div>

      </div>
    </div>
  );
}
