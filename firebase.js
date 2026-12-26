import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { getFirestore, collection, getDocs, doc, setDoc, deleteDoc, onSnapshot, addDoc, query, orderBy, limit, updateDoc, serverTimestamp, getDoc, where } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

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
  async registerCustomer(email, password) { return (await createUserWithEmailAndPassword(auth, email, password)).user; },
  async loginCustomer(email, password) { return (await signInWithEmailAndPassword(auth, email, password)).user; },
  async signOut() { return signOut(auth); },
  async loadProducts() {
    const snap = await getDocs(collection(db, "products"));
    return snap.docs.map(d => ({ ...d.data(), id: d.id }));
  },
  // Public read-only live subscription keeps mobile and desktop storefronts in sync.
  watchProducts(callback, onError) {
    return onSnapshot(collection(db, "products"), snap => {
      callback(snap.docs.map(d => ({ ...d.data(), id: d.id })));
    }, error => {
      console.error("Firestore product subscription failed:", error);
      if (onError) onError(error);
    });
  },
  async saveProduct(product) {
    const id = String(product.id);
    const data = { ...product, id, updatedAt: new Date().toISOString() };
    // Never store image bytes/base64 in Firestore. Use a hosted HTTPS image URL.
    if (typeof data.image === "string" && data.image.startsWith("data:")) data.image = "";
    if (Array.isArray(data.images)) data.images = data.images.filter(x => typeof x === "string" && /^https:\/\//i.test(x));
    await setDoc(doc(db, "products", id), data, { merge: true });
    return data;
  },
  async deleteProduct(id) { await deleteDoc(doc(db, "products", String(id))); },
  async saveShoppingState(state) {
    if (!auth.currentUser) throw new Error("Please sign in to sync your cart and wishlist.");
    const ref = doc(db, "users", auth.currentUser.uid, "shoppingState", "current");
    await setDoc(ref, {
      cart: Array.isArray(state.cart) ? state.cart : [],
      wishlist: Array.isArray(state.wishlist) ? state.wishlist : [],
      abandonedCheckout: Array.isArray(state.abandonedCheckout) ? state.abandonedCheckout : [],
      updatedAt: serverTimestamp()
    }, { merge: true });
  },
  async loadShoppingState() {
    if (!auth.currentUser) throw new Error("Please sign in to sync your cart and wishlist.");
    const ref = doc(db, "users", auth.currentUser.uid, "shoppingState", "current");
    const snap = await getDoc(ref);
    return snap.exists() ? snap.data() : null;
  },
  async loadSavedAddresses() {
    if (!auth.currentUser) throw new Error("Please sign in to manage saved addresses.");
    const snap = await getDocs(collection(db, "users", auth.currentUser.uid, "addresses"));
    return snap.docs.map(d => ({ ...d.data(), id: d.id }));
  },
  async saveAddress(address, id) {
    if (!auth.currentUser) throw new Error("Please sign in to save an address.");
    const ref = id ? doc(db, "users", auth.currentUser.uid, "addresses", String(id)) : doc(collection(db, "users", auth.currentUser.uid, "addresses"));
    await setDoc(ref, { ...address, updatedAtClient: Date.now(), updatedAt: serverTimestamp() }, { merge: true });
    return ref.id;
  },
  async deleteAddress(id) {
    if (!auth.currentUser) throw new Error("Please sign in to delete an address.");
    await deleteDoc(doc(db, "users", auth.currentUser.uid, "addresses", String(id)));
  },
  async createOrder(order) {
    if (!auth.currentUser) throw new Error("Please login before placing your order.");
    const payload = { ...order, customerUid: auth.currentUser.uid, customerEmail: auth.currentUser.email || "", createdAt: serverTimestamp(), status: "Order placed" };
    const ref = await addDoc(collection(db, "orders"), payload);
    // Public tracking document contains no customer name, phone or address.
    await setDoc(doc(db, "orderTracking", ref.id), {
      status: "Order Placed",
      total: Number(order.total) || 0,
      itemCount: Array.isArray(order.items) ? order.items.reduce((n, item) => n + (Number(item.quantity) || 0), 0) : 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return ref.id;
  },
  async loadCustomerOrders() {
    if (!auth.currentUser) throw new Error("Please login first.");
    const q = query(collection(db, "orders"), where("customerUid", "==", auth.currentUser.uid), orderBy("createdAt", "desc"), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ ...d.data(), id: d.id }));
  },
  async getCustomerOrder(id) {
    if (!auth.currentUser) throw new Error("Please login first.");
    const snap = await getDoc(doc(db, "orders", String(id)));
    if (!snap.exists() || snap.data().customerUid !== auth.currentUser.uid) return null;
    return { ...snap.data(), id: snap.id };
  },
  watchCustomerOrders(callback, onError) {
    if (!auth.currentUser) throw new Error("Please login first.");
    const q = query(collection(db, "orders"), where("customerUid", "==", auth.currentUser.uid), orderBy("createdAt", "desc"), limit(100));
    return onSnapshot(q, snap => callback(snap.docs.map(d => ({ ...d.data(), id: d.id }))), onError);
  },
  watchOrders(callback, onError) {
    const q = query(collection(db, "orders"), orderBy("createdAt", "desc"), limit(100));
    return onSnapshot(q, snap => callback(snap.docs.map(d => ({ ...d.data(), id: d.id }))), onError);
  },
  async updateOrderStatus(id, status) {
    const allowed = ["Order Placed", "Order Confirmed", "Processing", "Packed", "Shipped", "Delivered"];
    if (!allowed.includes(status)) throw new Error("Choose one of the available order statuses.");
    await updateDoc(doc(db, "orders", String(id)), { status, updatedAt: serverTimestamp() });
    await updateDoc(doc(db, "orderTracking", String(id)), { status, updatedAt: serverTimestamp() });
  },
  async getOrderTracking(id) {
    const snap = await getDoc(doc(db, "orderTracking", String(id).trim()));
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
  }
};

window.dispatchEvent(new Event("apl-firebase-ready"));
