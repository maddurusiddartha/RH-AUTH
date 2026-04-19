import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyC2CNLf5t5u8if0pSrvXX5pqGIUxdagX0E",
  authDomain: "royal-hotel-75f6e.firebaseapp.com",
  projectId: "royal-hotel-75f6e",
  storageBucket: "royal-hotel-75f6e.firebasestorage.app",
  messagingSenderId: "767583529458",
  appId: "1:767583529458:web:238f3f7a05cae57725a36b",
  measurementId: "G-V4XPYSFVWD"
};

const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

export { app, analytics };