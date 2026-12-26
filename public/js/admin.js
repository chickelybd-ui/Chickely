import { openStore, live, seed, COLS, byOrder, esc, col, ink, safeImg } from "./store.js";
import { LIBRARY } from "./seed.js";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const store = await openStore(), app = $("#app"), dlg = $("#dlg");
const DB = { settings: [], categories: [], products: [], slides: [], offers: [], orders: [] };
let view = "orders", filter = "active", user, stops = [], loaded = {}, dirty = false, known = null;
const site = () => ({ ...seed.settings.site, ...DB.settings.find(s => s.id === "site") });
const money = n => site().currency + Math.round(n || 0).toLocaleString("en-IN");
const toast = m => { const t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("on"), 2600); };
const attempt = async (f, ok) => { try { await f(); if (ok) toast(ok); return true; } catch (e) { console.error(e); toast(e.code === "permission-denied" ? "Not saved. This account has no admin rights." : /exceeds|longer|size/i.test(e.message) ? "Not saved. The picture is too large, try a smaller one." : "Not saved. Check your connection and try again."); return false; } };

/* ---------- what can be edited ---------- */
const catOpts = () => byOrder(DB.categories).map(c => [c.id, c.name]), prodOpts = () => [["", "None"], ...byOrder(DB.products).map(p => [p.id, p.name])];
const F = (k, l, t = "text", o = {}) => ({ k, l, t, ...o });
const LIST = {
  products: { title: "Menu items", one: "item", name: "name", sub: p => `${catOpts().find(c => c[0] === p.cat)?.[1] || "No category"}, ${money(p.price)}`, tint: "color", blank: { price: 0, old: 0, weight: 0, color: "#ffffff", visible: true, stock: true, tray: true, img: "" },
    fields: [F("name", "Name", "text", { need: 1 }), F("cat", "Category", "select", { opts: catOpts }), F("desc", "Description", "area", { w: 1 }), F("price", "Price", "num"), F("old", "Old price (0 for none)", "num"), F("weight", "Weight in grams", "num"), F("color", "Card colour", "color"), F("img", "Picture", "img", { w: 1, hint: "A PNG or WebP with a clear background looks best." }), F("visible", "Show on the site", "bool"), F("stock", "In stock today", "bool"), F("tray", "Show in Fill a tray", "bool")] },
  categories: { title: "Categories", one: "category", name: "name", sub: c => `${DB.products.filter(p => p.cat === c.id).length} items`, tint: "color", blank: { color: "#b3050b", visible: true, img: "", line: "" },
    fields: [F("name", "Name", "text", { need: 1 }), F("color", "Page colour", "color"), F("line", "Short line", "text", { w: 1 }), F("img", "Picture", "img", { w: 1 }), F("visible", "Show on the site", "bool")] },
  slides: { title: "Home slides", one: "slide", name: "word", sub: s => DB.products.find(p => p.id === s.product)?.name || "No item linked", tint: "bg", pic: s => s.imgs?.[0], blank: { bg: "#b3050b", color: "#fff1d6", imgs: [], visible: true, product: "" },
    fields: [F("word", "Big word", "text", { need: 1, hint: "One short word looks best." }), F("product", "Item it sells", "select", { opts: prodOpts }), F("bg", "Background", "color"), F("color", "Word colour", "color"), F("imgs", "Pictures, up to 4. The first is the biggest.", "imgs", { w: 1 }), F("visible", "Show on the site", "bool")] },
  offers: { title: "Offers", one: "offer", name: "word", sub: o => `${money(o.price)}${o.old > o.price ? `, was ${money(o.old)}` : ""}`, tint: "bg", pic: s => s.imgs?.[0], blank: { bg: "#0d7440", color: "#ffc21f", imgs: [], visible: true, price: 0, old: 0, weight: 0, desc: "" },
    fields: [F("word", "Offer name", "text", { need: 1, hint: "Two short words fill the poster well." }), F("desc", "What is in it", "area", { w: 1 }), F("price", "Offer price", "num"), F("old", "Old price", "num"), F("bg", "Background", "color"), F("color", "Word colour", "color"), F("imgs", "Pictures, up to 4", "imgs", { w: 1 }), F("visible", "Show on the site", "bool")] }
};
const PAGES = {
  text: { title: "Page text and nav", groups: [
    ["Sections and nav menu", [F("sections", "Order here is the order on the site. Turn one off to hide it.", "rows", { fixed: 1, cols: [F("label", "Name in the nav"), F("show", "Show", "bool")] })]],
    ["Inside the burger", [F("insideTitle", "Heading"), F("insideProduct", "Item it sells", "select", { opts: prodOpts }), F("insideText", "Text", "area", { w: 1 }), F("insideBg", "Background", "color"), F("layers", "Layers, top to bottom", "rows", { fixed: 1, cols: [F("text", "Layer")] })]],
    ["Menu book and range", [F("menuNote", "Note in the book"), F("rangeNote", "Note above the range")]],
    ["Fill a tray", [F("trayTitle", "Heading"), F("trayBg", "Background", "color"), F("trayText", "Text", "area", { w: 1 })]],
    ["Heat", [F("heatTitle", "Heading"), F("heatProduct", "Item it sells", "select", { opts: prodOpts }), F("heatText", "Text", "area", { w: 1 }), F("heats", "Spice levels, mild first", "rows", { blank: { name: "", text: "", bg: "#b3050b" }, cols: [F("name", "Name"), F("text", "Line", "text", { lg: 1 }), F("bg", "Colour", "color")] })]],
    ["Order and footer", [F("orderTitle", "Order heading"), F("footerLine", "Footer line"), F("footerBg", "Footer background", "color")]]] },
  shop: { title: "Shop settings", groups: [
    ["Open or closed", [F("open", "Taking orders now", "bool"), F("closedNote", "Message when closed")]],
    ["Brand", [F("name", "Shop name"), F("currency", "Currency sign"), F("logo", "Logo for light backgrounds", "img"), F("logoLight", "Logo for dark backgrounds", "img", { dk: 1 })]],
    ["Contact", [F("phone", "Phone"), F("whatsapp", "WhatsApp number with 880 (optional)"), F("address", "Address"), F("hours", "Opening hours"), F("facebook", "Facebook link"), F("instagram", "Instagram link"), F("mapUrl", "Google Maps link")]],
    ["Delivery", [F("delivery", "Offer delivery", "bool"), F("pickup", "Offer pickup", "bool"), F("minOrder", "Smallest order", "num"), F("zones", "Delivery areas", "rows", { blank: { name: "", fee: 0 }, cols: [F("name", "Area", "text", { lg: 1 }), F("fee", "Fee", "num")] })]],
    ["Payment", [F("cod", "Cash", "bool"), F("bkash", "bKash number (empty hides it)"), F("nagad", "Nagad number (empty hides it)")]]] }
};

/* ---------- form builder ---------- */
function field(f, v, set) {
  const id = "x" + Math.random().toString(36).slice(2, 8), el = document.createElement(f.t === "rows" || f.t === "img" || f.t === "imgs" ? "div" : "label");
  el.className = f.t === "bool" ? "sw" : `fl${f.w || f.t === "rows" ? " w" : ""}${f.lg ? " lg" : ""}`; const hint = f.hint ? `<small>${esc(f.hint)}</small>` : "";
  const mark = x => { dirty = true; set(x); };
  if (f.t === "bool") { el.innerHTML = `<input type="checkbox" ${v ? "checked" : ""}>${esc(f.l)}`; $("input", el).onchange = e => mark(e.target.checked); }
  else if (f.t === "select") { el.innerHTML = `${esc(f.l)}<select>${f.opts().map(([a, b]) => `<option value="${esc(a)}" ${a === v ? "selected" : ""}>${esc(b)}</option>`).join("")}</select>`; $("select", el).onchange = e => mark(e.target.value); }
  else if (f.t === "area") { el.innerHTML = `${esc(f.l)}<textarea rows="2">${esc(v)}</textarea>${hint}`; $("textarea", el).oninput = e => mark(e.target.value); }
  else if (f.t === "img") { const im = document.createElement("div"); el.innerHTML = `<span>${esc(f.l)}</span>`; el.append(im); el.insertAdjacentHTML("beforeend", hint); const draw = () => { im.className = "imgf"; im.innerHTML = `<div class="pv${f.dk ? " dk" : ""}">${v ? `<img src="${esc(safeImg(v))}" alt="">` : ""}</div>`; const b = document.createElement("button"); b.type = "button"; b.className = "btn alt"; b.textContent = v ? "Change picture" : "Choose picture"; b.onclick = () => pickImage(x => { v = x; mark(x); draw(); }); im.append(b); }; draw(); }
  else if (f.t === "imgs") { let a = [...(v || [])]; el.innerHTML = `<span>${esc(f.l)}</span><div class="imgf"></div>`; const box = $(".imgf", el), draw = () => { box.innerHTML = ""; a.forEach((s, i) => { const d = document.createElement("div"); d.innerHTML = `<div class="pv"><img src="${esc(safeImg(s))}" alt=""></div><button type="button" class="quiet del">Remove</button>`; $("button", d).onclick = () => { a.splice(i, 1); mark([...a]); draw(); }; box.append(d); }); if (a.length < 4) { const b = document.createElement("button"); b.type = "button"; b.className = "btn alt"; b.textContent = "Add picture"; b.onclick = () => pickImage(x => { a.push(x); mark([...a]); draw(); }); box.append(b); } }; draw(); }
  else if (f.t === "rows") { let a = structuredClone(v || []); el.innerHTML = `<span>${esc(f.l)}</span><div class="sub"></div>`; const box = $(".sub", el), up = () => mark(structuredClone(a)), draw = () => { box.innerHTML = ""; a.forEach((r, i) => { const ln = document.createElement("div"); ln.className = "ln"; f.cols.forEach(c => ln.append(field(c, r[c.k], x => { r[c.k] = x; up(); }))); if (f.k !== "layers") { const ctl = document.createElement("div"); ctl.className = "ctl"; ctl.innerHTML = `<button type="button" class="mv" aria-label="Move up">↑</button><button type="button" class="mv" aria-label="Move down">↓</button>${f.fixed ? "" : `<button type="button" class="quiet del">Remove</button>`}`; const [u, d, x] = $$("button", ctl), sw = j => { if (!a[j]) return; [a[i], a[j]] = [a[j], a[i]]; up(); draw(); }; u.onclick = () => sw(i - 1); d.onclick = () => sw(i + 1); if (x) x.onclick = () => { a.splice(i, 1); up(); draw(); }; ln.append(ctl); } box.append(ln); }); if (!f.fixed) { const b = document.createElement("button"); b.type = "button"; b.className = "btn alt"; b.textContent = "Add another"; b.onclick = () => { a.push({ ...f.blank }); up(); draw(); }; box.append(b); } }; draw(); }
  else { const n = f.t === "num"; el.innerHTML = `${esc(f.l)}<input id="${id}" type="${f.t === "color" ? "color" : n ? "number" : "text"}" ${n ? 'min="0" step="1" inputmode="numeric"' : ""} value="${esc(f.t === "color" ? col(v) : v ?? (n ? 0 : ""))}">${hint}`; $("input", el).oninput = e => mark(n ? Math.max(0, +e.target.value || 0) : e.target.value); }
  return el;
}

/* ---------- pictures: shrunk in the browser, then saved with the item ---------- */
async function shrink(file) {
  if (file.type === "image/svg+xml") { if (file.size > 150000) throw new Error("SVG too big"); return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(file); }); }
  const im = await createImageBitmap(file), c = document.createElement("canvas");
  for (let mx = 800, q = .84; mx > 250; mx -= 130, q -= .05) { const k = Math.min(1, mx / Math.max(im.width, im.height)); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); const x = c.getContext("2d"); x.clearRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); let u = c.toDataURL("image/webp", q); if (!u.startsWith("data:image/webp")) u = c.toDataURL("image/png"); if (u.length < 190000) return u; }
  throw new Error("too large");
}
function pickImage(done) {
  const d = document.createElement("dialog"); d.innerHTML = `<div class="in"><div class="top"><h2>Choose a picture</h2><button class="quiet">Close</button></div><label class="fl"><span>Upload from this device</span><input type="file" accept="image/*"></label><p class="err"></p><h2 style="margin:18px 0 10px">Chickely pictures</h2><div class="lib">${LIBRARY.map(s => `<button data-s="${s}"><img src="${s}" alt="${s.replace(/img\/|\.webp/g, "")}" loading="lazy"></button>`).join("")}</div></div>`; document.body.append(d); d.showModal(); d.onclose = () => d.remove();
  const end = s => { done(s); d.close(); }; $(".quiet", d).onclick = () => d.close(); $$(".lib button", d).forEach(b => b.onclick = () => end(b.dataset.s));
  $("input", d).onchange = async e => { const f = e.target.files[0]; if (!f) return; try { end(await shrink(f)); } catch { $(".err", d).textContent = "That picture could not be used. Try a JPG, PNG or WebP."; } };
}
function ask(q, yes, go) { dlg.innerHTML = `<div class="in"><h2>${esc(q)}</h2><div class="top" style="margin:20px 0;justify-content:flex-start"><button class="btn">${esc(yes)}</button><button class="quiet">Cancel</button></div></div>`; $(".btn", dlg).onclick = () => { dlg.close(); go(); }; $(".quiet", dlg).onclick = () => dlg.close(); dlg.showModal(); }

/* ---------- lists ---------- */
dlg.addEventListener("close", () => { if (!PAGES[view]) dirty = false; });
function edit(c, item) {
  const L = LIST[c], isNew = !item, v = structuredClone(item || { ...L.blank, ...(c === "products" ? { cat: catOpts()[0]?.[0] || "" } : {}) }); dirty = false;
  dlg.innerHTML = `<div class="in"><div class="top"><h2>${isNew ? "New " + L.one : esc(v[L.name])}</h2><button class="quiet" type="button">Close</button></div><form class="f"></form></div>`; const f = $("form", dlg); L.fields.forEach(x => f.append(field(x, v[x.k], n => v[x.k] = n)));
  f.insertAdjacentHTML("beforeend", `<div class="save"><button class="btn">Save ${L.one}</button><p class="err"></p>${isNew ? "" : `<button type="button" class="quiet del" style="margin-left:auto">Delete</button>`}</div>`); $(".quiet", dlg).onclick = () => dlg.close();
  f.onsubmit = async e => { e.preventDefault(); const need = L.fields.find(x => x.need && !String(v[x.k] || "").trim()); if (need) return $(".err", f).textContent = `${need.l} is empty.`; if (c === "products" && !v.cat) return $(".err", f).textContent = "Add a category first.";
    let id = v.id; if (!id) { const b = String(v[L.name]).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || L.one; id = b + "-" + Date.now().toString(36).slice(-5); v.order = Math.max(0, ...DB[c].map(x => x.order || 0)) + 1; } const b = $(".btn", f); b.disabled = true; if (await attempt(() => store.put(c, id, v), "Saved")) dlg.close(); b.disabled = false; };
  const del = $(".del[style]", f); if (del) del.onclick = () => { if (c === "categories" && DB.products.some(p => p.cat === v.id)) return $(".err", f).textContent = "Move or delete its items first."; dlg.close(); ask(`Delete ${v[L.name]}? It cannot be brought back.`, "Delete", () => attempt(() => store.del(c, v.id), "Deleted")); };
  dlg.showModal();
}
let pcat = "";
function drawList(m, c) {
  const L = LIST[c]; let rows = byOrder(DB[c]); if (c === "products" && pcat) rows = rows.filter(r => r.cat === pcat);
  m.innerHTML = `<div class="top"><h1>${L.title}</h1><button class="btn" id="new">Add ${L.one}</button></div>${c === "products" ? `<div class="tabs"><button data-c="" aria-pressed="${!pcat}">All</button>${catOpts().map(([i, n]) => `<button data-c="${esc(i)}" aria-pressed="${pcat === i}">${esc(n)}</button>`).join("")}</div>` : ""}<div class="rows">${rows.map((r, i) => `<div class="row" data-id="${esc(r.id)}"><div class="th" style="--c:${col(r[L.tint], "#fbf4f2")}"><img src="${esc(safeImg(L.pic ? L.pic(r) : r.img))}" alt=""></div><div><b>${esc(r[L.name])}</b><small>${esc(L.sub(r))}</small></div><label class="sw"><input type="checkbox" ${(c === "products" ? r.stock !== false : r.visible !== false) ? "checked" : ""}>${c === "products" ? "In stock" : "Visible"}</label><div class="ctl"><button class="mv" data-m="-1" aria-label="Move up" ${i ? "" : "disabled"}>↑</button><button class="mv" data-m="1" aria-label="Move down" ${i < rows.length - 1 ? "" : "disabled"}>↓</button><button class="quiet" data-e>Edit</button></div></div>`).join("") || `<p class="none">Nothing here yet. Add your first ${L.one}.</p>`}</div>`;
  $("#new").onclick = () => edit(c); $$(".tabs button", m).forEach(b => b.onclick = () => { pcat = b.dataset.c; draw(); });
  $$(".row", m).forEach((el, i) => { const r = rows[i]; $("[data-e]", el).onclick = () => edit(c, r); $("input", el).onchange = e => attempt(() => store.patch(c, r.id, { [c === "products" ? "stock" : "visible"]: e.target.checked }), "Saved"); $$("[data-m]", el).forEach(b => b.onclick = async () => { const o = rows[i + +b.dataset.m]; if (o) await attempt(async () => { const a = r.order ?? i, z = o.order ?? i + 1; await store.patch(c, r.id, { order: z === a ? a + +b.dataset.m : z }); await store.patch(c, o.id, { order: a }); }); }); });
}

/* ---------- settings pages ---------- */
function drawPage(m, key) {
  const P = PAGES[key], v = structuredClone(site()); delete v.id; dirty = false; const f = document.createElement("form"); f.className = "f"; m.innerHTML = `<div class="top"><h1>${P.title}</h1></div>`; const ch = {};
  P.groups.forEach(([t, fs]) => { f.insertAdjacentHTML("beforeend", `<div class="grp"><h2>${t}</h2></div>`); fs.forEach(x => f.append(field(x, v[x.k], n => ch[x.k] = n))); });
  f.insertAdjacentHTML("beforeend", `<div class="save"><button class="btn">Save changes</button></div>`); f.onsubmit = async e => { e.preventDefault(); if (await attempt(() => store.put("settings", "site", { ...site(), ...ch }), "Saved")) { dirty = false; } }; m.append(f);
}

/* ---------- orders ---------- */
const ST = { new: ["New", "#ff9500", "cooking", "Start cooking"], cooking: ["Cooking", "#b3050b", "way", "Send out"], way: ["On the way", "#12678c", "done", "Mark delivered"], done: ["Delivered", "#0d7440"], cancelled: ["Cancelled", "#8a7a78"] };
const when = t => t ? new Date(t).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true }) : "";
function check(o) { let bad = 0; for (const i of o.items || []) { const p = (i.kind === "o" ? DB.offers : DB.products).find(p => p.id === i.id); if (!p || p.price !== i.price) bad = 1; } const s = (o.items || []).reduce((a, i) => a + i.qty * i.price, 0); return bad || s + (o.fee || 0) !== o.total || (o.mode === "delivery" && !site().zones.some(z => z.name === o.zone && +z.fee === o.fee)); }
function drawOrders(m) {
  const all = [...DB.orders].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)), act = o => ["new", "cooking", "way"].includes(o.status), rows = all.filter(o => filter === "active" ? act(o) : !act(o)), d0 = new Date().setHours(0, 0, 0, 0), td = all.filter(o => o.createdAt >= d0 && o.status !== "cancelled");
  m.innerHTML = `<div class="top"><h1>Orders</h1><label class="sw"><input type="checkbox" id="op" ${site().open ? "checked" : ""}>Taking orders now</label></div><div class="stats"><div><b>${td.length}</b>orders today</div><div><b>${money(td.reduce((a, o) => a + (+o.total || 0), 0))}</b>ordered today</div><div><b>${all.filter(o => o.status === "new").length}</b>waiting to start</div></div><div class="tabs"><button data-f="active" aria-pressed="${filter === "active"}">Active</button><button data-f="past" aria-pressed="${filter === "past"}">Finished</button></div><div class="orders">${rows.map(o => { const s = ST[o.status] || ST.new, pick = o.mode === "pickup", tel = String(o.phone).replace(/[^\d+]/g, ""); return `<article class="ord" style="--k:${s[1]}" data-id="${esc(o.id)}"><header><b>${esc(o.no)}</b><span>${s[0] === "On the way" && pick ? "Ready to collect" : s[0]}, ${when(o.createdAt)}</span></header><div><strong>${esc(o.name)}</strong>, <a href="tel:${esc(tel)}">${esc(o.phone)}</a><br>${pick ? "Pickup" : `${esc(o.address)}<br>${esc(o.zone)}`}${o.note ? `<br>Note: ${esc(o.note)}` : ""}</div><ul>${(Array.isArray(o.items) ? o.items : []).map(i => `<li><span>${+i.qty} x ${esc(i.name)}${i.heat ? ` (${esc(i.heat)})` : ""}</span><span>${money(i.qty * i.price)}</span></li>`).join("")}${o.fee ? `<li><span>Delivery</span><span>${money(o.fee)}</span></li>` : ""}</ul><div class="tot"><span>${{ cod: "Cash", bkash: "bKash", nagad: "Nagad" }[o.pay] || ""}</span><span>${money(o.total)}</span></div>${o.trx ? `<div>Transaction ID: <strong>${esc(o.trx)}</strong>. Match it in your ${o.pay === "nagad" ? "Nagad" : "bKash"} app before cooking.</div>` : ""}${act(o) && check(o) ? `<div class="warn">These prices do not match your current menu. Check the total before cooking.</div>` : ""}<div class="acts">${s[2] ? `<button class="btn" data-to="${s[2]}">${s[2] === "way" && pick ? "Ready to collect" : s[2] === "done" && pick ? "Mark collected" : s[3]}</button><button class="quiet del" data-to="cancelled">Cancel order</button>` : `<button class="quiet del" data-del>Delete</button>`}</div></article>`; }).join("")}</div>${rows.length ? "" : `<p class="none">${filter === "active" ? "No active orders. New ones appear here by themselves." : "No finished orders yet."}</p>`}`;
  $("#op").onchange = e => attempt(() => store.put("settings", "site", { ...site(), open: e.target.checked }), e.target.checked ? "Open for orders" : "Closed for orders"); $$(".tabs button", m).forEach(b => b.onclick = () => { filter = b.dataset.f; draw(); });
  $$(".ord", m).forEach(el => { const id = el.dataset.id; $$("[data-to]", el).forEach(b => b.onclick = () => { const go = () => attempt(() => store.patch("orders", id, { status: b.dataset.to }), "Updated"); b.dataset.to === "cancelled" ? ask("Cancel this order? The customer will see it.", "Cancel order", go) : go(); }); const d = $("[data-del]", el); if (d) d.onclick = () => ask("Delete this order for good?", "Delete", () => attempt(() => store.del("orders", id), "Deleted")); });
}
let snd; const ding = () => { try { snd ||= new AudioContext(); [660, 880, 1100].forEach((f, i) => { const o = snd.createOscillator(), g = snd.createGain(), t = snd.currentTime + i * .16; o.frequency.value = f; g.gain.setValueAtTime(.22, t); g.gain.exponentialRampToValueAtTime(.001, t + .35); o.connect(g).connect(snd.destination); o.start(t); o.stop(t + .36); }); } catch {} };

/* ---------- backup ---------- */
function drawBackup(m) {
  const data = JSON.stringify(Object.fromEntries(COLS.map(c => [c, Object.fromEntries(DB[c].map(({ id, ...v }) => [id, v]))])));
  m.innerHTML = `<div class="top"><h1>Backup</h1></div><form class="f"><div class="grp"><h2>Save a copy</h2><p>Menu, offers, text and settings in one file. Orders are not included.</p><div><button type="button" class="btn" id="dl">Download backup</button> <button type="button" class="btn alt" id="cp">Copy as text</button></div></div><div class="grp"><h2>Bring a copy back</h2><p>Items with the same ID are replaced. Nothing else is deleted.</p><label class="fl"><span>Backup file</span><input type="file" id="up" accept=".json"></label></div><div class="grp"><h2>Starter menu</h2><p>Puts the original sample menu, slides, offers and settings back.</p><div><button type="button" class="btn alt" id="sd">Load starter menu</button></div></div></form>`;
  $("#dl").onclick = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([data], { type: "application/json" })); a.download = "chickely-backup.json"; a.click(); }; $("#cp").onclick = () => navigator.clipboard.writeText(data).then(() => toast("Copied"), () => toast("Copy was blocked. Use Download."));
  $("#up").onchange = async e => { let j; try { j = JSON.parse(await e.target.files[0].text()); } catch { return toast("That is not a backup file."); } if (!j.settings || !j.products) return toast("That is not a backup file."); ask("Replace matching items with this backup?", "Bring it back", () => attempt(async () => { for (const c of COLS) for (const [id, v] of Object.entries(j[c] || {})) await store.put(c, id, v); }, "Backup restored")); };
  $("#sd").onclick = () => ask("Load the starter menu? Items and settings with the same ID go back to the samples.", "Load starter menu", () => attempt(() => store.loadSeed(), "Starter menu loaded"));
}

/* ---------- shell ---------- */
const NAV = [["orders", "Orders"], ["products", "Menu items"], ["categories", "Categories"], ["slides", "Home slides"], ["offers", "Offers"], ["text", "Text and nav"], ["shop", "Shop settings"], ["backup", "Backup"]];
function shell() {
  app.innerHTML = `<div class="shell"><nav class="side" aria-label="Admin"><img src="img/logo-light.svg" alt="Chickely">${NAV.map(([k, l]) => `<button data-v="${k}">${l}${k === "orders" ? "<i hidden></i>" : ""}</button>`).join("")}<div class="end"><span>${esc(user.email)}</span>${live ? `<a href="index.html" target="_blank">See the site</a><button id="out">Sign out</button>` : ""}</div></nav><main class="main"><div id="note"></div><div id="view"></div></main></div>`;
  $$(".side [data-v]").forEach(b => b.onclick = () => { const go = () => { view = b.dataset.v; dirty = false; draw(); scrollTo(0, 0); }; dirty ? ask("Leave without saving your changes?", "Leave", go) : go(); }); if (live) $("#out").onclick = () => store.logout();
}
function draw() {
  if (!$("#view")) return; const n = DB.orders.filter(o => o.status === "new").length, i = $(".side i"); i.textContent = n; i.hidden = !n; $$(".side [data-v]").forEach(b => b.setAttribute("aria-current", b.dataset.v === view)); document.title = (n ? `(${n}) ` : "") + "Chickely admin";
  const empty = live && COLS.every(c => loaded[c]) && !DB.settings.length; $("#note").innerHTML = !live ? `<p class="bar">Demo mode. Changes stay in this browser only, until Firebase is connected.</p>` : empty ? `<p class="bar">The database is empty. <button class="quiet" id="fs">Load starter menu</button></p>` : ""; if (empty) $("#fs").onclick = () => attempt(() => store.loadSeed(), "Starter menu loaded");
  const m = $("#view"); if (view === "orders") drawOrders(m); else if (view === "backup") drawBackup(m); else if (PAGES[view]) drawPage(m, view); else drawList(m, view);
}
function start() {
  shell(); draw(); stops.forEach(f => f()); stops = [...COLS, "orders"].map(c => store.watch(c, (rows, cached) => { DB[c] = rows; if (!cached) loaded[c] = 1;
    if (c === "orders") { const ids = new Set(rows.map(r => r.id)); if (known && rows.some(r => r.status === "new" && !known.has(r.id))) { ding(); toast("New order"); } if (known || rows.length || !cached) known = ids; }
    if (!(PAGES[view] && (dirty || c !== "settings"))) draw(); else { const n = DB.orders.filter(o => o.status === "new").length, i = $(".side i"); i.textContent = n; i.hidden = !n; } }));
}
function login(msg = "") {
  stops.forEach(f => f()); stops = []; app.innerHTML = `<div class="login"><form><img src="img/logo.svg" alt="Chickely"><h1>Admin</h1><label class="fl">Email<input name="e" type="email" autocomplete="username" required></label><label class="fl">Password<input name="p" type="password" autocomplete="current-password" required style="width:100%;min-height:46px;padding:9px 12px;border:1.5px solid #cdb5b1;border-radius:9px"></label><p class="err">${esc(msg)}</p><button class="btn">Sign in</button></form></div>`;
  $("form").onsubmit = async e => { e.preventDefault(); const f = e.target, b = $(".btn", f); b.disabled = true; try { await store.login(f.e.value, f.p.value); } catch (x) { console.error(x); $(".err", f).textContent = /network/.test(x.code) ? "No connection. Try again." : /too-many/.test(x.code) ? "Too many tries. Wait a few minutes." : "Email or password is wrong."; b.disabled = false; } };
}
store.onUser(u => { user = u; if (!u) return login(); if (!u.admin) { app.innerHTML = `<div class="login"><div><h1>One step left</h1><p>${esc(u.email)} is signed in but is not an admin yet. In Firebase, open Firestore, make a collection named <b>admins</b>, and add a document with this ID:</p><code>${esc(u.uid)}</code><button class="btn" id="re">I added it, check again</button><button class="quiet" id="out">Sign out</button></div></div>`; $("#re").onclick = () => location.reload(); $("#out").onclick = () => store.logout(); return; } start(); });
