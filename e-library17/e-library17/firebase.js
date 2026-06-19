import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-app.js";
import { getAuth, GoogleAuthProvider } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-storage.js";

const firebaseConfig = {
  apiKey: "AIzaSyD_oqssmDUTC95KxBi0tF1dKI_UMsbyJpQ",
  authDomain: "e-library-b5a58.firebaseapp.com",
  projectId: "e-library-b5a58",
  storageBucket: "e-library-b5a58.firebasestorage.app",
  messagingSenderId: "85814589713",
  appId: "1:85814589713:web:838bd042ebb6cd3992f4b0",
  measurementId: "G-HTQKJH42E3"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);
const googleProvider = new GoogleAuthProvider();

export { app, auth, db, storage, googleProvider };
