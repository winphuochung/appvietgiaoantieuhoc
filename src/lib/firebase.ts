import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from "firebase/auth";
import { getFirestore, collection, addDoc, getDocs, query, where, orderBy, serverTimestamp, doc, getDoc } from "firebase/firestore";

// Sử dụng biến môi trường (Vite sử dụng import.meta.env)
// Nếu chưa có, dùng thông tin mock để app không bị crash
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "mock-api-key",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "mock.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "mock-project",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "mock.appspot.com",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "0000000000",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:00000:web:00000"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

export const loginWithGoogle = async () => {
  try {
    if (firebaseConfig.apiKey.startsWith("mock")) {
       alert("LƯU Ý: Đây là giao diện giả lập vì hệ thống chưa được cấp cấu hình Firebase thật. Đăng nhập giả lập thành công!");
       return { 
           uid: "mock-user-123", 
           displayName: "Giáo viên Demo", 
           email: "demo@edu.vn", 
           photoURL: "https://ui-avatars.com/api/?name=Giao+Vien&background=0D8ABC&color=fff" 
       };
    }
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error) {
    console.error("Lỗi đăng nhập:", error);
    throw error;
  }
};

export const logout = async () => {
  if (firebaseConfig.apiKey.startsWith("mock")) {
     return;
  }
  return signOut(auth);
};

export { auth, db, collection, addDoc, getDocs, query, where, orderBy, serverTimestamp, doc, getDoc };
