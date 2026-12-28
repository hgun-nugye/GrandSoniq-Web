export interface FirebasePublicConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

export const firebaseConfig: FirebasePublicConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY ?? '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ?? 'grandsoniq-demo',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ?? '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID ?? '',
};

/**
 * Kiểm tra xem dự án đã cấu hình biến môi trường Firebase thật hay đang chạy chế độ Demo Local Store.
 * Trong bản đề mô này, mọi thao tác Cloud Functions và Firestore được mô phỏng nguyên tử ở `demoStore.tsx`.
 */
export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.appId,
);

export const FIREBASE_RUNTIME_LABEL = isFirebaseConfigured
  ? `Firebase Project: ${firebaseConfig.projectId}`
  : 'Demo Local Store · Đồng bộ mô phỏng GrandSoniq Android';
