import React, { useEffect, useState } from 'react';
import { db, collection, query, where, getDocs, orderBy } from '../lib/firebase';
import { Loader2, FileText, Calendar, BookOpen } from 'lucide-react';
import LessonViewer from './LessonViewer';

interface SavedLesson {
  id: string;
  lessonName: string;
  subject: string;
  grade: string;
  createdAt: any;
  lessonText: string;
}

interface LessonStorageProps {
  user: any;
}

export default function LessonStorage({ user }: LessonStorageProps) {
  const [lessons, setLessons] = useState<SavedLesson[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedLesson, setSelectedLesson] = useState<SavedLesson | null>(null);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    const fetchLessons = async () => {
      try {
        setLoading(true);
        // Lưu ý: Nếu Firebase chưa có composite index cho where(userId) + orderBy(createdAt),
        // query này có thể bị lỗi, yêu cầu click link để tạo index. Tạm thời chỉ where.
        const q = query(
          collection(db, "lessonPlans"),
          where("userId", "==", user.uid)
        );
        const querySnapshot = await getDocs(q);
        const fetchedLessons: SavedLesson[] = [];
        querySnapshot.forEach((doc) => {
          fetchedLessons.push({ id: doc.id, ...doc.data() } as SavedLesson);
        });
        
        // Sắp xếp local để tránh lỗi thiếu index của Firestore
        fetchedLessons.sort((a, b) => {
          const timeA = a.createdAt?.seconds || 0;
          const timeB = b.createdAt?.seconds || 0;
          return timeB - timeA; // Mới nhất lên trước
        });

        setLessons(fetchedLessons);
      } catch (err: any) {
        console.error("Lỗi lấy giáo án:", err);
        setError("Không thể tải danh sách giáo án. " + err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchLessons();
  }, [user]);

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] text-center">
        <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mb-4">
          <FileText className="w-8 h-8" />
        </div>
        <h3 className="text-xl font-bold text-gray-900 mb-2">Chưa đăng nhập</h3>
        <p className="text-gray-500 max-w-md">Vui lòng đăng nhập ở góc phải phía trên để xem các giáo án bạn đã lưu trữ an toàn trên đám mây.</p>
      </div>
    );
  }

  if (selectedLesson) {
    return (
      <div className="max-w-6xl mx-auto space-y-6">
        <button 
          onClick={() => setSelectedLesson(null)}
          className="text-xs font-bold text-blue-600 hover:text-blue-800 uppercase tracking-widest flex items-center gap-1"
        >
          &larr; Quay lại danh sách
        </button>
        <LessonViewer 
          content={selectedLesson.lessonText}
          lessonInfo={{
            lessonName: selectedLesson.lessonName,
            grade: selectedLesson.grade,
            subject: selectedLesson.subject,
            bookSeries: ""
          }}
          user={user}
        />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="border-b border-black pb-4">
        <p className="text-[10px] uppercase tracking-[0.25em] text-stone-400 font-bold mb-1">KHO LƯU TRỮ CÁ NHÂN</p>
        <h2 className="font-serif text-4xl font-light italic text-[#1A1A1A]">Giáo Án Của Tôi.</h2>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-stone-400" />
        </div>
      ) : error ? (
        <div className="p-4 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>
      ) : lessons.length === 0 ? (
        <div className="text-center py-16 bg-stone-50 rounded-2xl border border-dashed border-stone-300">
          <p className="text-stone-500 mb-2">Chưa có giáo án nào được lưu.</p>
          <p className="text-xs text-stone-400">Hãy tạo kế hoạch bài dạy ở tab đầu tiên và nhấn "Lưu vào Kho" nhé.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {lessons.map(lesson => (
            <div 
              key={lesson.id} 
              onClick={() => setSelectedLesson(lesson)}
              className="bg-white border border-stone-200 rounded-xl p-5 hover:shadow-md transition-shadow cursor-pointer group"
            >
              <div className="flex justify-between items-start mb-4">
                <span className="px-2 py-1 bg-amber-100 text-amber-800 text-[10px] font-bold rounded uppercase tracking-wider">
                  Lớp {lesson.grade}
                </span>
                {lesson.createdAt && (
                  <span className="flex items-center gap-1 text-[10px] text-stone-400">
                    <Calendar className="w-3 h-3" />
                    {new Date(lesson.createdAt.seconds * 1000).toLocaleDateString('vi-VN')}
                  </span>
                )}
              </div>
              <h3 className="font-bold text-gray-900 group-hover:text-blue-600 transition-colors mb-2 line-clamp-2">
                {lesson.lessonName}
              </h3>
              <p className="text-sm text-stone-500 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" /> {lesson.subject}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
