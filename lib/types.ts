// lib/types.ts

// يمثل الاستجابة الناجحة من الـ API
export interface ApiSuccessResponse<T> {
  status: "success";
  message: string;
  data: T;
}

// يمثل استجابة الخطأ من الـ API
export interface ApiErrorResponse {
  status: "fail" | "error";
  message?: string; // --- تم جعلها اختيارية ---
  errors?: string[];
}

// بيانات المستخدم التي تعود بعد تسجيل الدخول أو إنشاء الحساب
export interface User {
  id: string;
  name: string;
  email: string;
  role: "User" | "Admin";
  isVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

// بيانات التوكن التي تعود بعد تسجيل الدخول
export interface AuthToken {
  token: string;
  user: User;
}
