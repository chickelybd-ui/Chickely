// One data layer for the site and the admin panel.
// Firebase when firebase-config.js is filled in, this browser's storage when it is not.
import { firebaseConfig } from "../firebase-config.js";
import { seed } from "./seed.js";

export const live = Boolean(firebaseConfig.apiKey);
export const COLS = ["settings", "categories", "products", "slides", "offers"];
const V = "13.5.1";
const clone = o => JSON.parse(JSON.stringify(o));
export const byOrder = a => [...a].sort((x, y) => (x.order ?? 999) - (y.order ?? 999));
export const uid = () => {
  const c = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  return Array.from(crypto.getRandomValues(new Uint8Array(20)), n => c[n % c.length]).join("");
};

/* ---------- demo ---------- */
const KEY = "chickely-demo-v1";
function demoStore() {
  let mem = null; const subs = new Set();
  const fresh = () => ({ ...clone(seed), orders: {} });
  const read = () => {
    try { const s = localStorage.getItem(KEY); if (s) return (mem = JSON.parse(s)); } catch {}
    return mem || (mem = fresh());
  };
  const write = d => {
    mem = d;
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {}
    subs.forEach(f => f());
  };
  addEventListener("storage", e => { if (e.key === KEY) { read(); subs.forEach(f => f()); } });
  const list = c => Object.entries(read()[c] || {}).map(([id, v]) => ({ ...v, id }));
  const sub = f => { subs.add(f); queueMicrotask(f); return () => subs.delete(f); };
  return {
    watch: (c, cb) => sub(() => cb(list(c))),
    watchDoc: (c, id, cb) => sub(() => cb((read()[c] || {})[id] || null)),
    async put(c, id, v) { const d = read(); (d[c] ||= {})[id] = clone(v); write(d); },
    async patch(c, id, v) { const d = read(); Object.assign(d[c][id], clone(v)); write(d); },
    async del(c, id) { const d = read(); delete d[c][id]; write(d); },
    async placeOrder(id, o) { await this.put("orders", id, { ...o, createdAt: Date.now() }); },
    async loadSeed() { write({ ...clone(seed), orders: read().orders || {} }); },
    onUser(cb) { cb({ demo: true, email: "Demo", admin: true }); },
    async login() {}, async logout() {}
  };
}

/* ---------- firebase ---------- */
async function fireStore() {
  const base = `https://www.gstatic.com/firebasejs/${V}/`;
  const [{ initializeApp }, fs] = await Promise.all([import(base + "firebase-app.js"), import(base + "firebase-firestore.js")]);
  const app = initializeApp(firebaseConfig);
  let db;
  try { db = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) }); }
  catch { db = fs.getFirestore(app); }
  const ref = (c, id) => fs.doc(db, c, id);
  const norm = d => { const v = d.data({ serverTimestamps: "estimate" }); if (v?.createdAt?.toMillis) v.createdAt = v.createdAt.toMillis(); return v; };
  const strip = v => { const o = clone(v); delete o.id; return o; };
  let auth, A;
  const needAuth = async () => { if (!auth) { A = await import(base + "firebase-auth.js"); auth = A.getAuth(app); } };
  return {
    watch(c, cb, err) {
      const q = c === "orders" ? fs.query(fs.collection(db, c), fs.orderBy("createdAt", "desc"), fs.limit(200)) : fs.collection(db, c);
      return fs.onSnapshot(q, s => cb(s.docs.map(d => ({ ...norm(d), id: d.id })), s.metadata.fromCache), e => { console.error(c, e); err?.(e); });
    },
    watchDoc: (c, id, cb) => fs.onSnapshot(ref(c, id), d => cb(d.exists() ? norm(d) : null), e => { console.error(e); cb(null); }),
    put: (c, id, v) => fs.setDoc(ref(c, id), strip(v)),
    patch: (c, id, v) => fs.updateDoc(ref(c, id), v),
    del: (c, id) => fs.deleteDoc(ref(c, id)),
    placeOrder: (id, o) => fs.setDoc(ref("orders", id), { ...strip(o), createdAt: fs.serverTimestamp() }),
    async loadSeed() {
      const b = fs.writeBatch(db);
      for (const c of COLS) for (const [id, v] of Object.entries(seed[c])) b.set(ref(c, id), strip(v));
      await b.commit();
    },
    async onUser(cb) {
      await needAuth();
      A.onAuthStateChanged(auth, async u => {
        if (!u) return cb(null);
        let admin = false;
        try { admin = (await fs.getDoc(ref("admins", u.uid))).exists(); } catch {}
        cb({ email: u.email, uid: u.uid, admin });
      });
    },
    async login(email, pass) { await needAuth(); await A.signInWithEmailAndPassword(auth, email, pass); },
    async logout() { await needAuth(); await A.signOut(auth); }
  };
}
export const openStore = () => live ? fireStore() : Promise.resolve(demoStore());
export { seed };

/* ---------- small helpers shared by both pages ---------- */
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const col = (c, d = "#b3050b") => /^#[0-9a-f]{3,8}$/i.test(c || "") ? c : d;
export const ink = c => { // readable text colour for a ground
  let h = col(c).slice(1); if (h.length < 6) h = [...h].map(x => x + x).join("");
  const [r, g, b] = [0, 2, 4].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  return .2126 * r + .7152 * g + .0722 * b > .27 ? "#3a0610" : "#fff1d6";
};
export const safeUrl = u => /^(https?:\/\/)/i.test(u || "") ? u : "";
export const safeImg = u => /^(img\/|https:\/\/|data:image\/(png|jpe?g|webp|gif|svg\+xml)[;,])/i.test(u || "") ? u : "";
