import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { getFirestore, collection, getDocs, doc, setDoc, deleteDoc, query, orderBy } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCq_g_twZek_37QRQXrmP-eFOoAnn3bDrk",
  authDomain: "ap-loomora.firebaseapp.com",
  projectId: "ap-loomora",
  storageBucket: "ap-loomora.firebasestorage.app",
  messagingSenderId: "327767330027",
  appId: "1:327767330027:web:01854ea3c8ef2fc74f82ae"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const ADMIN_EMAIL = "aploomora@gmail.com";

window.aplFirebase = {
  auth,
  onAuthStateChanged(callback) { return onAuthStateChanged(auth, callback); },
  async signIn(email, password) {
    const result = await signInWithEmailAndPassword(auth, email, password);
    if ((result.user.email || "").toLowerCase() !== ADMIN_EMAIL) {
      await signOut(auth);
      throw new Error("This account is not authorised as the store admin.");
    }
    return result.user;
  },
  async signOut() { return signOut(auth); },
  async loadProducts() {
    const snap = await getDocs(collection(db, "products"));
    return snap.docs.map(d => ({ ...d.data(), id: d.id }));
  },
  async saveProduct(product) {
    const id = String(product.id);
    const data = { ...product, id, updatedAt: new Date().toISOString() };
    // Base64 data URLs are deliberately not sent to Firestore; image hosting is configured separately.
    if (typeof data.image === "string" && data.image.startsWith("data:")) delete data.image;
    if (Array.isArray(data.images)) data.images = data.images.filter(x => typeof x === "string" && !x.startsWith("data:"));
    await setDoc(doc(db, "products", id), data, { merge: true });
    return data;
  },
  async deleteProduct(id) { await deleteDoc(doc(db, "products", String(id))); }
};

window.dispatchEvent(new Event("apl-firebase-ready"));
