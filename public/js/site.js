import { openStore, live, seed, COLS, byOrder, uid, esc, col, ink, safeUrl, safeImg } from "./store.js";
import { Toys } from "./toys.js";

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
const phone = matchMedia("(max-width:760px)");
const store = await openStore();
let S = {}, D = {};                       // site settings, lists
const mem = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const money = n => (S.currency || "৳") + Math.round(n || 0).toLocaleString("en-IN");
const priceTag = p => `<span class="price">${p.old > p.price ? `<s>${money(p.old)}</s>` : ""}${money(p.price)}</span>`;
const ground = (el, c) => { el.style.setProperty("--bg", col(c)); el.style.setProperty("--ink", ink(c)); };
const pic = (src, alt = "") => `<img src="${esc(safeImg(src))}" alt="${esc(alt)}" loading="lazy">`;
const shade = flip => `<div class="shade${flip ? " flip" : ""}"></div>`;
const count = (el, to, f) => { const from = el._n || 0; el._n = to; if (calm) return el.textContent = f(to); const t0 = performance.now(), run = t => { if (el._n !== to) return; const k = Math.min(1, (t - t0) / 450); el.textContent = f(from + (to - from) * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(run); }; requestAnimationFrame(run); };
const toast = m => { const t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("on"), 2400); };
const product = id => D.products.find(p => p.id === id);

/* ---------- cart ---------- */
let cart = mem.get("chickely-cart", []);
const find = l => l.kind === "o" ? D.offers.find(o => o.id === l.id) : product(l.id);
const lines = () => cart.map(l => ({ ...l, item: find(l) })).filter(l => l.item && l.item.stock !== false);
const qtyOf = id => cart.filter(l => l.id === id).reduce((a, l) => a + l.qty, 0);
function add(id, { kind = "p", heat = "", n = 1, from } = {}) {
  const it = kind === "o" ? D.offers.find(o => o.id === id) : product(id);
  if (!it) return;
  if (it.stock === false) return toast(`${it.name} is sold out today`);
  const l = cart.find(l => l.id === id && l.kind === kind && l.heat === heat);
  if (l) l.qty += n; else cart.push({ id, kind, heat, qty: n });
  cart = cart.filter(l => l.qty > 0); saveCart();
  if (n > 0) { fly(from, it.img || it.imgs?.[0]); toast(`${it.name || it.word} added`); }
}
function saveCart() {
  mem.set("chickely-cart", cart); const ls = lines(), n = ls.reduce((a, l) => a + l.qty, 0), t = ls.reduce((a, l) => a + l.qty * l.item.price, 0);
  $("#cartLbl").textContent = n ? `${n} | ${money(t)}` : "Order"; $("#cartTab").classList.toggle("has", n > 0); $("#cartTab").setAttribute("aria-label", `Your order, ${n} items`);
  $$("[data-n]").forEach(e => { const q = qtyOf(e.dataset.n); if (e.classList.contains("add")) e.textContent = q || "+"; else { e.textContent = q; e.hidden = !q; } });
  drawBill();
}
function fly(from, src) {
  if (!from || calm || !src) return;
  const a = from.getBoundingClientRect(), b = $("#cartTab").getBoundingClientRect(), i = new Image(); i.src = safeImg(src); i.className = "fly"; i.alt = "";
  const s = 120; i.style.cssText = `width:${s}px;height:${s}px;left:${a.left + a.width / 2 - s / 2}px;top:${a.top + a.height / 2 - s / 2}px`; document.body.append(i);
  const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + 20 - a.top - a.height / 2;
  i.animate([{ transform: "scale(.4)" }, { transform: `translate(${dx * .4}px,${dy * .5 - 90}px) scale(1) rotate(-20deg)`, offset: .45 }, { transform: `translate(${dx}px,${dy}px) scale(.15) rotate(30deg)`, opacity: .5 }], { duration: 650, easing: "ease-in-out" }).onfinish = () => { i.remove(); const c = $("#cartTab"); c.classList.remove("bump"); void c.offsetWidth; c.classList.add("bump"); };
}
document.addEventListener("click", e => { const b = e.target.closest("[data-add]"); if (b) add(b.dataset.add, { kind: b.dataset.kind || "p", from: b }); });

/* ---------- food groups on a stage: x, width, height, base in % (desktop | phone) ---------- */
const SPOT = {
  1: [[50, 92, 100, 0, 50, 96, 100]],
  2: [[42, 58, 100, 0, 38, 72, 96], [80, 34, 62, -2, 82, 38, 58]],
  3: [[40, 52, 100, 0, 34, 66, 94], [73, 26, 66, 3, 76, 38, 62], [91, 17, 58, -2, 90, 26, 54]],
  4: [[44, 40, 100, 0, 44, 62, 96], [68, 22, 68, 4, 78, 38, 64], [83, 15, 60, 0, 91, 24, 56], [22, 24, 30, -4, 17, 36, 32]]
};
const group = imgs => { const a = (imgs || []).map(safeImg).filter(Boolean).slice(0, 4), sp = SPOT[a.length] || []; const z = [2, 1, 3, 4];
  return a.map((s, i) => { const [x, w, h, b, mx, mw, mh] = sp[i]; return `<div class="it" style="--x:${x};--w:${w};--h:${h};--b:${b}%;--mx:${mx};--mw:${mw};--mh:${mh};--i:${i};z-index:${z[i]}">${`<img src="${esc(s)}" alt="">`}</div>`; }).join(""); };
function fit(el, W, H) { if (!el) return; el.style.fontSize = "100px"; const s = document.createRange(); s.selectNodeContents(el); const w = s.getBoundingClientRect().width || 1; el.style.fontSize = Math.min(W / w * 100, H / .92) + "px"; }

/* ---------- hero ---------- */
let hero = 0, heroT;
function drawHome() {
  const el = $("#home"), sl = D.slides; if (!sl.length) return el.hidden = true;
  el.innerHTML = sl.map((s, i) => `<div class="scene" data-i="${i}"><div class="word" style="color:${col(s.color, "#fff1d6")}" aria-hidden="true">${esc(s.word)}</div>${shade(i % 2)}<div class="plate-stage">${group(s.imgs)}</div></div>`).join("") + `<div class="hero-foot"><div><h1></h1><p></p></div><div class="picks" role="group" aria-label="Choose a dish">${sl.map((s, i) => `<button data-i="${i}">${esc(s.word)}</button>`).join("")}</div><div class="buy"></div></div>`;
  $$(".picks button", el).forEach(b => b.onclick = () => go(+b.dataset.i, true));
  fitHome(); go(Math.min(hero, sl.length - 1)); 
  let x0; el.ontouchstart = e => x0 = e.touches[0].clientX; el.ontouchend = e => { const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 50) go(hero + (d < 0 ? 1 : -1), true); };
  if (!calm) el.onpointermove = e => { if (e.pointerType !== "mouse") return; const r = el.getBoundingClientRect(), k = (e.clientX - r.left) / r.width - .5; $$(".plate-stage", el).forEach(p => p.style.translate = `${-k * 34}px 0`); };
}
function fitHome() { const el = $("#home"); $$(".word", el).forEach(w => fit(w, el.clientWidth - (phone.matches ? 28 : 90), w.clientHeight)); }
function go(i, byHand) {
  const sl = D.slides, el = $("#home"); hero = (i + sl.length) % sl.length; const s = sl[hero], p = product(s.product);
  ground(el, s.bg); paintLogo(); $$(".scene", el).forEach((x, k) => x.classList.toggle("on", k === hero)); $$(".picks button", el).forEach((x, k) => x.setAttribute("aria-pressed", k === hero));
  $("h1", el).textContent = p?.name || s.word; $(".hero-foot p", el).textContent = p?.desc || "";
  $(".buy", el).innerHTML = p ? `${priceTag(p)}<button class="btn" data-add="${esc(p.id)}">Add to order</button>` : "";
  clearInterval(heroT); if (!calm && !byHand && sl.length > 1) heroT = setInterval(() => { if (scrollY < innerHeight * .5 && !document.hidden) go(hero + 1); }, 6500);
}

/* ---------- inside ---------- */
const LAY = ["bun-top", "sauce", "leaf-b", "tomato", "cheese", "fried", "leaf-a", "bun-bottom"];
function drawInside() {
  const el = $("#inside"); ground(el, S.insideBg); const p = product(S.insideProduct);
  el.innerHTML = `<div class="pin">${""}<div class="copy"><h2>${esc(S.insideTitle)}</h2><p>${esc(S.insideText)}</p>${p ? `<button class="btn red" data-add="${esc(p.id)}">Add ${esc(p.name)}, ${money(p.price)}</button>` : ""}</div><div class="stack">${[...LAY].reverse().map(n => `<img src="img/layer-${n}.webp" alt="" data-l="${LAY.indexOf(n)}">`).join("")}</div><ol class="lays">${LAY.map((_, i) => `<li data-l="${i}">${esc(S.layers?.[i]?.text || "")}</li>`).join("")}</ol></div>`;
  const base = [1.4, .9, .55, .2, -.25, -.45, -1, -1.15];
  const imgs = $$(".stack img", el), lis = $$(".lays li", el); let hot = -1;
  const paint = () => {
    const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    const p = Math.max(0, Math.min(1, -r.top / (r.height - innerHeight))); let k = p < .4 ? p / .4 : p > .72 ? (1 - p) / .28 : 1; k = k * k * (3 - 2 * k); if (calm) k = 1;
    const now = k > .25 && p < .8 ? Math.min(7, Math.floor((p - .12) / .085)) : -1; const h = hot >= 0 ? hot : now; const g = $(".stack", el).clientHeight;
    imgs.forEach(m => { const i = +m.dataset.l; m.style.transform = `translate(${h === i ? -g * .05 : 0}px,${-base[i] * g * .29 * k}px) rotate(${k * (i % 2 ? 2.2 : -2.2)}deg)`; });
    lis.forEach((l, i) => l.classList.toggle("hot", i === h));
  };
  lis.forEach((l, i) => { l.onpointerenter = () => { hot = i; paint(); }; l.onpointerleave = () => { hot = -1; paint(); }; });
  removeEventListener("scroll", drawInside.f); drawInside.f = () => requestAnimationFrame(paint); addEventListener("scroll", drawInside.f, { passive: true }); paint();
}

/* ---------- menu book ---------- */
const burstPath = (() => { let d = ""; for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2, r = i % 2 ? 84 : 99; d += (i ? "L" : "M") + (100 + Math.cos(a) * r).toFixed(1) + " " + (100 + Math.sin(a) * r).toFixed(1); } return d + "Z"; })();
let page = -1, turning = false;
const inCat = c => D.products.filter(p => p.cat === c.id);
const leftPage = c => `<div class="pg l pic" style="--bg:${col(c.color)};--ink:${ink(c.color)}"><h2>${esc(c.name)}</h2><div class="burst"><svg viewBox="0 0 200 200" aria-hidden="true"><path d="${burstPath}"/></svg>${pic(c.img)}</div><p>${esc(c.line)}</p></div>`;
const rightPage = c => `<div class="pg r"><div class="list"><p>${esc(S.menuNote)}</p>${inCat(c).map(p => `<button class="dish${p.stock === false ? " out" : ""}" data-add="${esc(p.id)}">${pic(p.img)}<span><b>${esc(p.name)}<span class="n" data-n="${esc(p.id)}" hidden></span></b><small>${p.stock === false ? "Sold out today" : esc(p.desc)}</small></span>${priceTag(p)}</button>`).join("") || "<p>Nothing here yet.</p>"}</div></div>`;
const cover = () => `<div class="pg r"><div class="cover"><img src="${esc(safeImg(S.logoLight))}" alt=""><div class="big">Menu</div></div></div>`;
function drawMenu() {
  const el = $("#menu"), cs = D.categories; if (!cs.length) return el.hidden = true;
  el.innerHTML = `<img class="prop a" src="img/fries.webp" alt=""><img class="prop b" src="img/wings.webp" alt=""><img class="prop c" src="img/cola.webp" alt=""><h2 hidden>Menu</h2><div class="book"></div><div class="toc" role="group" aria-label="Menu pages">${cs.map((c, i) => `<button data-i="${i}">${esc(c.name)}</button>`).join("")}</div>`;
  $$(".toc button", el).forEach(b => b.onclick = () => turn(+b.dataset.i)); page = Math.min(page, cs.length - 1);
  setBook(); const io = new IntersectionObserver(e => { if (e[0].isIntersecting && page < 0) setTimeout(() => page < 0 && turn(0), 500); }, { threshold: .55 }); io.observe($(".book", el));
  $(".book", el).onclick = e => { if (page < 0) turn(0); else if (e.target.closest(".pic")) turn((page + 1) % cs.length); };
}
function setBook() {
  const b = $("#menu .book"), cs = D.categories, c = cs[Math.max(0, page)]; if (phone.matches && page < 0) page = 0; b.classList.toggle("shut", page < 0);
  b.innerHTML = leftPage(c) + (page < 0 ? cover() : rightPage(c)); $$("#menu .toc button").forEach((x, i) => x.setAttribute("aria-pressed", i === page)); marks();
}
function turn(i) {
  if (i === page || turning) return; const b = $("#menu .book"), cs = D.categories, from = page, fwd = i > from;
  if (phone.matches || calm) { page = i; setBook(); if (!calm) b.animate([{ opacity: .2, transform: "translateX(30px)" }, {}], 260); return; }
  turning = true; const A = cs[from], B = cs[i], leaf = document.createElement("div"); leaf.className = "leaf" + (fwd ? "" : " back");
  const face = h => h.replace(/class="pg (l|r)/, 'class="pg $1 rev');
  if (fwd) { b.innerHTML = (A ? leftPage(A) : `<div class="pg l" style="visibility:hidden"></div>`) + rightPage(B); leaf.innerHTML = (A ? rightPage(A) : cover()) + face(leftPage(B)); }
  else { b.innerHTML = leftPage(B) + rightPage(A); leaf.innerHTML = leftPage(A) + face(rightPage(B)); }
  b.classList.remove("shut"); b.append(leaf); page = i; marks(); $$("#menu .toc button").forEach((x, k) => x.setAttribute("aria-pressed", k === i));
  leaf.animate([{ transform: "rotateY(0)" }, { transform: `rotateY(${fwd ? -180 : 180}deg)` }], { duration: 850, easing: "cubic-bezier(.45,.05,.3,1)", fill: "forwards" }).onfinish = () => { turning = false; setBook(); };
}
const marks = () => $$("[data-n]").forEach(e => { const q = qtyOf(e.dataset.n); if (e.classList.contains("add")) e.textContent = q || "+"; else { e.textContent = q; e.hidden = !q; } });

/* ---------- range ---------- */
let rc = 0;
function drawRange() {
  const el = $("#range"), cs = D.categories; if (!cs.length) return el.hidden = true; rc = Math.min(rc, cs.length - 1);
  el.innerHTML = `${shade(1)}<div class="r-top"><div class="cats" role="group" aria-label="Range">${cs.map((c, i) => `<button data-i="${i}">${esc(c.name)}</button>`).join("")}</div><p>${esc(S.rangeNote)}</p></div><div class="bento"></div>`;
  $$(".cats button", el).forEach(b => b.onclick = () => { rc = +b.dataset.i; cards(); b.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" }); }); cards();
}
function cards() {
  const el = $("#range"), c = D.categories[rc], ps = inCat(c), g = $(".bento", el), n = ps.length; ground(el, c.color); paintLogo();
  $$(".cats button", el).forEach((b, i) => b.setAttribute("aria-pressed", i === rc)); g.className = "bento" + (n <= 3 ? " few" : n === 4 ? " four" : "");
  const last = n > 4 && !phone.matches ? 1 + (4 - (n + 2) % 4) % 4 : n === 3 ? 4 : 0;
  g.innerHTML = ps.map((p, i) => { const k = ink(p.color); return `<article class="card" style="--c:${col(p.color, "#ffffff")};--ci:${k};--i:${i}${last > 1 && i === n - 1 ? `;grid-column:span ${phone.matches ? 2 : last}` : ""}">${p.stock === false ? `<span class="tag">Sold out</span>` : p.old > p.price ? `<span class="tag">Save ${money(p.old - p.price)}</span>` : ""}${pic(p.img, p.name)}<h3>${esc(p.name)}</h3><p>${esc(p.desc)}</p><div class="meta">${priceTag(p)}${p.weight ? `<span>${p.weight.toLocaleString("en-IN")} g</span>` : ""}</div><button class="add${k === "#fff1d6" ? " dk" : ""}" data-add="${esc(p.id)}" data-n="${esc(p.id)}" aria-label="Add ${esc(p.name)}">+</button></article>`; }).join(""); marks();
}

/* ---------- tray ---------- */
let toys, tray = [];
function drawTray() {
  const el = $("#tray"); ground(el, S.trayBg); const ps = D.products.filter(p => p.tray && p.stock !== false).slice(0, 12); tray = [];
  const ticks = Array.from({ length: 24 }, (_, i) => `<path d="M100 ${i % 6 ? 22 : 18}V30" transform="rotate(${i * 15} 100 100)" stroke="#3a0610" stroke-width="${i % 6 ? 2 : 4}"/>`).join("");
  el.innerHTML = `${shade()}<div class="t-grid"><div class="t-left"><div><h2>${esc(S.trayTitle)}</h2><p>${esc(S.trayText)}</p></div><div class="chips">${ps.map(p => `<button class="chip" data-t="${esc(p.id)}">${pic(p.img)}${esc(p.name)}<span>${money(p.price)}</span></button>`).join("")}</div></div><div class="pit"><div class="sc"><img src="img/scale.webp" alt=""><svg viewBox="0 0 900 629" aria-hidden="true"><g transform="translate(300 262) scale(1.5)"><circle cx="100" cy="100" r="96" fill="#d9d4ca"/><circle cx="100" cy="100" r="88" fill="#fffaf0"/>${ticks}${[0, 1, 2, 3].map(k => `<text x="${[100, 156, 100, 44][k]}" y="${[52, 107, 166, 107][k]}" text-anchor="middle" font-family="Baloo" font-weight="700" font-size="18" fill="#3a0610">${["0", "1", "2", "3"][k]}</text>`).join("")}<text x="100" y="136" text-anchor="middle" font-family="Baloo" font-size="14" font-weight="600" fill="#b3050b">kg</text><g class="needle" style="transform-origin:100px 100px;transition:transform .7s cubic-bezier(.3,1.7,.5,1)"><path d="M96 118 100 26 104 118Z" fill="#b3050b"/></g><circle cx="100" cy="100" r="8" fill="#3a0610"/></g></svg></div></div><div class="t-right"><div class="big" id="tw">0 g</div><div class="price" id="tp">${money(0)}</div><p class="hint" id="th">The tray is empty.</p><div class="acts"><button class="link" id="tc">Clear</button><button class="btn dark" id="ta">Add all to order</button></div></div></div>`;
  const pit = $(".pit", el), sc = $(".sc", el); toys = new Toys(pit); let G;
  const lay = () => {
    const W = pit.clientWidth, H = pit.clientHeight; if (!W) return; const w = Math.min(W * .98, H * (phone.matches ? .72 : .82), 520), h = w * 629 / 900; sc.style.width = w + "px"; sc.style.height = h + "px"; G = { W, w, y: H - h + h * .035 };
    toys.clear(); const R = Toys.rect; toys.wall(R(W / 2, G.y + 14, w * .9, 28), R(W / 2 - w * .47, G.y - 2, w * .09, 14, .42), R(W / 2 + w * .47, G.y - 2, w * .09, 14, -.42)); const t = tray; tray = []; t.forEach((id, i) => setTimeout(() => drop(id), i * 90));
  };
  const sum = () => { const ps = tray.map(product).filter(Boolean), g = ps.reduce((a, p) => a + (p.weight || 0), 0), m = ps.reduce((a, p) => a + p.price, 0);
    count($("#tw"), g, v => Math.round(v).toLocaleString("en-IN") + " g"); count($("#tp"), m, money); $(".needle", el).style.transform = `rotate(${g / 4000 * 360}deg)`; $("#ta").disabled = !ps.length;
    $("#th").textContent = !ps.length ? "The tray is empty." : g > 3900 ? "The scale is begging for mercy." : ps.length === 1 ? "One thing. Keep going." : `${ps.length} things on the tray.`; };
  const drop = id => { const p = product(id); if (!p || !G) return; if (tray.length >= 14) return toast("The tray is full. Add it to your order first."); tray.push(id); const im = new Image(); im.onload = () => { const area = Math.sqrt((p.weight || 200)) * G.w * .0105 + G.w * .09, r = im.naturalWidth / im.naturalHeight, w = Math.min(area * Math.sqrt(r), G.w * .42), h = w / r; toys.add(im.src, G.W / 2 + (Math.random() - .5) * G.w * .42, -h, w, h, { angle: (Math.random() - .5) * .3, home0: 1 }); }; im.src = safeImg(p.img); sum(); };
  $$(".chip", el).forEach(b => b.onclick = () => drop(b.dataset.t)); $("#tc").onclick = () => { tray = []; toys.empty(); sum(); };
  $("#ta").onclick = e => { const n = tray.length; tray.forEach(id => add(id)); fly(e.target, product(tray[0])?.img); tray = []; toys.empty(); sum(); toast(`${n} ${n === 1 ? "thing" : "things"} added to your order`); };
  let lw = 0; new ResizeObserver(() => { if (Math.abs(pit.clientWidth - lw) > 2) { lw = pit.clientWidth; lay(); } }).observe(pit); sum();
  const io = new IntersectionObserver(e => { if (e[0].isIntersecting) { io.disconnect(); if (!tray.length) ps.slice(0, 1).concat(ps.slice(-2)).forEach((p, i) => setTimeout(() => drop(p.id), 300 + i * 260)); } }, { threshold: .4 }); io.observe(pit);
}

/* ---------- heat ---------- */
let heat = 0;
function drawHeat() {
  const el = $("#heat"), hs = S.heats || [], p = product(S.heatProduct); if (!hs.length || !p) return el.hidden = true; heat = Math.min(heat, hs.length - 1);
  const pod = `<svg viewBox="0 0 34 46" aria-hidden="true"><path d="M17 12C27 10 30 18 27 27 24 37 14 43 5 43 13 36 11 30 10 23 9 16 11 13 17 12Z"/><path d="M17 12C17 7 20 4 24 3" fill="none"/></svg>`;
  el.innerHTML = `${shade()}<div class="h-grid"><div class="h-copy"><h2>${esc(S.heatTitle)}</h2><p>${esc(S.heatText)}</p><div class="dial" role="group" aria-label="Spice level">${hs.map((h, i) => `<button data-i="${i}" aria-label="${esc(h.name)}">${pod}</button>`).join("")}</div><div class="lvl" aria-live="polite"><h3></h3><p></p></div><div class="buy">${priceTag(p)}<button class="btn" id="ha"></button></div></div><div class="heat-pic"><div class="big" aria-hidden="true"></div>${pic(p.img, p.name)}</div></div>`;
  const set = (i, shake) => { heat = i; const h = hs[i], k = hs.length > 1 ? i / (hs.length - 1) : 0, im = $(".heat-pic img", el); ground(el, h.bg); paintLogo(); $(".lvl h3", el).textContent = h.name; $(".lvl p", el).textContent = h.text; $(".heat-pic .big", el).textContent = h.name; $("#ha").textContent = `Add it ${h.name}`;
    im.style.setProperty("--hue", -k * 24 + "deg"); im.style.setProperty("--sat", 1 + k * .75); im.style.setProperty("--bri", 1 - k * .1); im.style.setProperty("--rot", -6 + k * 16 + "deg"); if (shake) { im.classList.remove("shake"); void im.offsetWidth; im.classList.add("shake"); }
    $$(".dial button", el).forEach((b, n) => { b.classList.toggle("lit", n <= i); b.setAttribute("aria-pressed", n === i); }); };
  $$(".dial button", el).forEach(b => b.onclick = () => set(+b.dataset.i, true)); $("#ha").onclick = e => add(p.id, { heat: hs[heat].name, from: e.target }); set(heat);
}

/* ---------- offers ---------- */
let off = 0;
const ringSvg = `<svg viewBox="0 0 200 80" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="M28 14C70-2 160 0 188 26 210 54 150 80 92 77 34 76-6 58 6 32 14 12 60 4 120 7"/></svg>`;
function drawOffers() {
  const el = $("#offers"), os = D.offers; if (!os.length) return el.hidden = true; off = Math.min(off, os.length - 1); el.innerHTML = ""; ground(el, os_(off)); el.append(poster(off));
}
function poster(i) {
  const os = D.offers, o = os[i], d = document.createElement("div"); d.className = "poster"; ground(d, o.bg); d.style.setProperty("--pc", col(o.color, "#fff1d6"));
  d.innerHTML = `${shade(i % 2)}<div class="pw"><h2 hidden>${esc(o.word)}</h2>${o.word.split(/\s+/).map(w => `<span aria-hidden="true">${esc(w)}</span>`).join("")}</div><div class="food">${group(o.imgs)}</div><div class="p-foot"><div><span class="price ring">${ringSvg}${o.old > o.price ? `<s>${money(o.old)}</s>` : ""}${money(o.price)}</span><p>${esc(o.desc)}</p></div><div class="nums" role="group" aria-label="Offers">${os.map((x, k) => `<button data-i="${k}" aria-pressed="${k === i}" aria-label="${esc(x.word)}" style="--b:${col(x.color)};--bi:${ink(x.color)}">${k + 1}</button>`).join("")}</div><button class="btn" data-add="${esc(o.id)}" data-kind="o">Add this offer</button></div>`;
  $$(".nums button", d).forEach(b => b.onclick = () => rip(+b.dataset.i)); requestAnimationFrame(() => fitPoster(d)); return d;
}
const fitPoster = d => { const b = $(".pw", d); if (!b) return; const sp = $$("span", b), H = b.clientHeight / sp.length; const each = sp.map(s => { s.style.fontSize = "100px"; return b.clientWidth / s.offsetWidth * 100; }); const m = Math.min(...each, H / .92 * 1.02); sp.forEach(s => s.style.fontSize = m + "px"); };
const os_ = i => D.offers[i].bg;
function rip(i) {
  if (i === off) return; const el = $("#offers"), old = el.lastElementChild, nx = poster(i), fwd = i > off; off = i; el.append(nx); ground(el, os_(i)); paintLogo(); if (calm) return old.remove();
  const N = 26, jag = Array.from({ length: N + 1 }, () => Math.random() * 7), edge = x => `polygon(${[...jag.map((j, k) => `${x + (fwd ? j : -j)}% ${k / N * 100}%`), ...(fwd ? ["120% 100%", "120% 0%"] : ["-20% 100%", "-20% 0%"])].join(",")})`;
  nx.animate([{ clipPath: edge(fwd ? 104 : -4) }, { clipPath: edge(fwd ? -8 : 108) }], { duration: 700, easing: "cubic-bezier(.6,0,.2,1)" }).onfinish = () => old.remove();
}

/* ---------- order ---------- */
let form = mem.get("chickely-form", {}), track = mem.get("chickely-track", null), unwatch, live_order;
function drawOrder() {
  const el = $("#order"), pays = [["cod", "Cash", S.cod], ["bkash", "bKash", S.bkash], ["nagad", "Nagad", S.nagad]].filter(p => p[2]), modes = [["delivery", "Bring it to me", S.delivery], ["pickup", "I'll pick it up", S.pickup]].filter(m => m[2]);
  if (!modes.some(m => m[0] === form.mode)) form.mode = modes[0]?.[0] || "pickup"; if (!pays.some(p => p[0] === form.pay)) form.pay = pays[0]?.[0] || "cod";
  const seg = (n, list) => list.length < 2 ? "" : `<div class="seg" role="radiogroup">${list.map(([v, l]) => `<label><input type="radio" name="${n}" value="${v}" ${form[n] === v ? "checked" : ""}>${l}</label>`).join("")}</div>`;
  el.innerHTML = `${shade(1)}<div class="o-grid"><div class="sack"><img src="img/bag.webp" alt=""><div id="stampBox"></div></div><div class="bill" id="bill"></div><div id="side"><form class="form" id="form" novalidate><h2>${esc(S.orderTitle)}</h2>${seg("mode", modes)}<label class="fld">Name<input id="f-name" name="name" autocomplete="name" maxlength="60" value="${esc(form.name)}"></label><label class="fld">Phone<input id="f-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="16" placeholder="01XXXXXXXXX" value="${esc(form.phone)}"></label><div class="form" data-del><label class="fld">Area<select id="f-zone" name="zone">${(S.zones || []).map((z, i) => `<option value="${i}" ${+form.zone === i ? "selected" : ""}>${esc(z.name)}, ${money(z.fee)} delivery</option>`).join("")}</select></label><label class="fld">Address<textarea id="f-address" name="address" rows="2" autocomplete="street-address" maxlength="300">${esc(form.address)}</textarea></label></div><label class="fld">Note for the kitchen<input id="f-note" name="note" maxlength="200" value="${esc(form.note)}"></label>${seg("pay", pays)}<div class="paynote" id="paynote"></div><p class="err" id="err" role="alert"></p><button class="btn" id="place"></button></form></div></div>`;
  const f = $("#form"); f.oninput = () => { const v = Object.fromEntries(new FormData(f)); form = { ...form, ...v }; const { trx, ...keep } = form; mem.set("chickely-form", keep); $$(".bad", f).forEach(b => b.classList.remove("bad")); $("#err").textContent = ""; drawBill(true); };
  f.onsubmit = place; drawBill(); if (track) follow();
}
const totals = () => { const ls = lines(), sub = ls.reduce((a, l) => a + l.qty * l.item.price, 0), z = S.zones?.[+form.zone || 0], fee = form.mode === "delivery" && ls.length ? +(z?.fee || 0) : 0; return { ls, sub, fee, total: sub + fee, zone: z?.name || "" }; };
function drawBill(soft) {
  if (!$("#bill")) return; const { ls, sub, fee, total } = totals(), head = t => `<header><img src="${esc(safeImg(S.logo))}" alt="${esc(S.name)}"><b>${t}</b></header>`;
  $("[data-del]").hidden = form.mode !== "delivery"; $("[data-del]").style.display = form.mode !== "delivery" ? "none" : "";
  if (!soft || $("#paynote").dataset.p !== form.pay) { const n = { bkash: S.bkash, nagad: S.nagad }[form.pay], pn = $("#paynote"); pn.dataset.p = form.pay; pn.hidden = !n; pn.style.display = n ? "" : "none"; pn.innerHTML = n ? `Send the total to <b>${esc(n)}</b>, then enter the transaction ID.<label class="fld">Transaction ID<input id="f-trx" name="trx" maxlength="30" value="${esc(form.trx)}"></label>` : ""; }
  const pb = $("#place"); pb.disabled = !ls.length || !S.open; pb.textContent = !S.open ? "Kitchen closed" : `Place order, ${money(total)}`; if (!S.open) $("#err").textContent = S.closedNote;
  if (live_order) return;
  $("#bill").innerHTML = head("Your order") + (ls.length ? `<ul>${ls.map(l => { const k = esc(JSON.stringify([l.id, l.kind, l.heat])); return `<li>${pic(l.item.img || l.item.imgs?.[0])}<span><b>${esc(l.item.name || l.item.word)}</b><small>${l.heat ? esc(l.heat) + ", " : ""}${money(l.item.price * l.qty)}</small></span><span class="qty"><button data-q="-1" data-k="${k}" aria-label="One less">-</button><span>${l.qty}</span><button data-q="1" data-k="${k}" aria-label="One more">+</button></span></li>`; }).join("")}</ul><div class="sum"><div><span>Food</span><span>${money(sub)}</span></div>${form.mode === "delivery" ? `<div><span>Delivery</span><span>${money(fee)}</span></div>` : ""}<div class="tot"><span>Total</span><span>${money(total)}</span></div></div>` : `<div class="empty"><img src="img/drumstick.webp" alt=""><p>Nothing in the bag yet.</p><a class="btn red" href="#menu">Open the menu</a></div>`);
  $$("#bill [data-q]").forEach(b => b.onclick = () => { const [id, kind, h] = JSON.parse(b.dataset.k), l = cart.find(l => l.id === id && l.kind === kind && l.heat === h); l.qty += +b.dataset.q; cart = cart.filter(l => l.qty > 0); saveCart(); });
}
async function place(e) {
  e.preventDefault(); const t = totals(), err = (m, id) => { $("#err").textContent = m; const i = id && $("#" + id); if (i) { i.closest(".fld").classList.add("bad"); i.focus(); } };
  const ph = (form.phone || "").replace(/[০-৯]/g, d => "০১২৩৪৫৬৭৮৯".indexOf(d)).replace(/[\s-]/g, "").replace(/^\+?88(?=01)/, "");
  if (!t.ls.length) return err("Add something to your order first."); if (!(form.name || "").trim()) return err("Tell us your name.", "f-name"); if (!/^01[3-9]\d{8}$/.test(ph)) return err("Enter an 11 digit mobile number that starts with 01.", "f-phone");
  if (form.mode === "delivery" && (form.address || "").trim().length < 6) return err("Add your house, road and area.", "f-address"); if (t.sub < (S.minOrder || 0)) return err(`The smallest order is ${money(S.minOrder)}.`);
  if (form.pay !== "cod" && (form.trx || "").trim().length < 6) return err("Enter the transaction ID from your payment.", "f-trx");
  const id = uid(), o = { no: String(1000 + Math.floor(Math.random() * 9000)), name: form.name.trim(), phone: ph, mode: form.mode, zone: form.mode === "delivery" ? t.zone : "", address: form.mode === "delivery" ? form.address.trim() : "", note: (form.note || "").trim(), pay: form.pay, trx: form.pay === "cod" ? "" : form.trx.trim(), items: t.ls.map(l => ({ id: l.id, kind: l.kind, name: l.item.name || l.item.word, qty: l.qty, price: l.item.price, heat: l.heat })), subtotal: t.sub, fee: t.fee, total: t.total, status: "new" };
  const b = $("#place"); b.disabled = true; b.textContent = "Sending your order";
  try { await store.placeOrder(id, o); } catch (x) { console.error(x); b.disabled = false; b.textContent = "Try again"; return err("The order did not go through. Check your connection and try again."); }
  form.trx = ""; cart = []; track = { id }; mem.set("chickely-track", track); live_order = o; saveCart(); follow(); $("#order").scrollIntoView({ behavior: "smooth" });
}
function follow() {
  unwatch?.(); unwatch = store.watchDoc("orders", track.id, o => {
    if (!o) { if (!live_order) stopTrack(); return; } live_order = o; const pick = o.mode === "pickup", steps = [["new", "Order received"], ["cooking", "In the fryer"], ["way", pick ? "Ready to collect" : "On the way"], ["done", pick ? "Collected" : "Delivered"]], at = steps.findIndex(s => s[0] === o.status), bad = o.status === "cancelled";
    $("#stampBox").innerHTML = bad ? "" : `<div class="stamp">${esc(o.no)}</div>`;
    $("#bill").innerHTML = `<header><img src="${esc(safeImg(S.logo))}" alt="${esc(S.name)}"><b>Order ${esc(o.no)}</b></header>${bad ? `<div class="empty"><p>This order was cancelled. Call us if that looks wrong.</p></div>` : `<ul class="steps">${steps.map(([, l], i) => `<li class="${i <= at ? "ok" : ""}${i === at ? " now" : ""}"><i></i>${l}</li>`).join("")}</ul>`}<ul>${o.items.map(i => `<li style="grid-template-columns:1fr auto"><span><b>${i.qty} x ${esc(i.name)}</b>${i.heat ? `<small>${esc(i.heat)}</small>` : ""}</span><span>${money(i.qty * i.price)}</span></li>`).join("")}</ul><div class="sum"><div class="tot"><span>Total</span><span>${money(o.total)}</span></div></div>`;
    const wa = String(S.whatsapp || "").replace(/\D/g, ""), txt = `Order ${o.no}\n${o.items.map(i => `${i.qty} x ${i.name}${i.heat ? ` (${i.heat})` : ""}`).join("\n")}\nTotal ${money(o.total)}\n${o.name}, ${o.phone}\n${o.address}`;
    $("#side").innerHTML = `<div class="form"><h2>${bad ? "Cancelled." : at === 3 ? "Enjoy it hot." : at === 2 ? (pick ? "Come and get it." : "It's on the way.") : at === 1 ? "It's sizzling." : "Got it."}</h2><p>${bad ? "" : "This page updates by itself as the kitchen moves your order along."}</p><p>Questions? Call <a href="tel:${esc(S.phone)}" style="color:inherit"><b>${esc(S.phone)}</b></a> and say order ${esc(o.no)}.</p>${wa ? `<a class="btn" target="_blank" rel="noopener" href="https://wa.me/${wa}?text=${encodeURIComponent(txt)}">Send on WhatsApp too</a>` : ""}<button class="btn" id="again">Start a new order</button></div>`;
    $("#again").onclick = stopTrack;
  });
}
function stopTrack() { unwatch?.(); unwatch = null; track = null; live_order = null; mem.set("chickely-track", null); drawOrder(); }

/* ---------- footer ---------- */
let yard;
function drawFoot() {
  const el = $("#foot"); ground(el, S.footerBg); const so = [["Facebook", S.facebook], ["Instagram", S.instagram], ["Map", S.mapUrl]].filter(x => safeUrl(x[1]));
  el.innerHTML = `${shade()}<div class="yard" aria-hidden="true"></div><div class="f-row"><h3>${esc(S.footerLine)}</h3><ul>${S.sections.filter(s => s.show).map(s => `<li><a href="#${esc(s.id)}">${esc(s.label)}</a></li>`).join("")}</ul><div><p>${esc(S.address)}</p><p>${esc(S.hours)}</p><p><a href="tel:${esc(S.phone)}">${esc(S.phone)}</a>${so.map(([n, u]) => `, <a href="${esc(u)}" target="_blank" rel="noopener">${n}</a>`).join("")}</p></div><a class="btn red" href="#order">Order now</a></div>`;
  const box = $(".yard", el); yard = new Toys(box); let done = 0;
  const L = [["c0", 652, 629], ["h", 283, 344], ["i", 142, 312], ["c1", 222, 236], ["k", 322, 335], ["e", 254, 248], ["l", 174, 329], ["y", 404, 384]];
  const build = () => {
    const W = box.clientWidth, H = box.clientHeight; yard.clear(); yard.wall(Toys.rect(W / 2, H + 30, W * 3, 60), Toys.rect(-30, H / 2 - 300, 60, H + 1200), Toys.rect(W + 30, H / 2 - 300, 60, H + 1200)); const own = S.logo === seed.settings.site.logo;
    const k = Math.min(W * .8 / 2453, H * .6 / 629); let x = (W - 2453 * k) / 2; if (own) for (const [n, w, h] of L) { yard.add(`img/letter-${n}.webp`, x + w * k / 2, H - h * k / 2 - 4, w * k, h * k, { fw: .92, fh: .98 }); x += w * k; }
    const s = Math.max(66, Math.min(140, W * .1)); D.products.filter(p => !/combo/.test(p.img)).slice(0, phone.matches ? 6 : 10).forEach((p, i) => setTimeout(() => { if (box.isConnected) yard.add(safeImg(p.img), W * (.08 + .84 * ((i * .37) % 1)), -s - i * 20, s, s * .92, { angle: i }); }, 500 + i * 160));
  };
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); done = box.clientWidth; build(); } }, { threshold: .25 }).observe(box);
  new ResizeObserver(() => { if (done && Math.abs(done - box.clientWidth) > 4) { done = box.clientWidth; build(); } }).observe(box);
}

/* ---------- frame ---------- */
function drawFrame() {
  const secs = S.sections.filter(s => document.getElementById(s.id)?.parentElement === $("#main")); $$("#main>section").forEach(s => s.hidden = true);
  secs.forEach(s => { const e = document.getElementById(s.id); $("#main").append(e); e.hidden = !s.show; });
  $("#nav").innerHTML = secs.filter(s => s.show).map(s => `<a class="tab" href="#${esc(s.id)}">${esc(s.label)}</a>`).join("") + (live ? "" : `<button class="tab adm">Admin demo</button>`); if (!live) $("#nav .adm").onclick = openAdmin; document.title = `${S.name} | Crispy fried chicken`;
  const cur = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { $$("#nav .tab").forEach(t => t.setAttribute("aria-current", t.hash === "#" + e.target.id));  } }), { rootMargin: "-45% 0px -54%" });
  $$("#main>section:not([hidden]),#order,#foot").forEach(s => cur.observe(s)); drawFrame.o?.disconnect(); drawFrame.o = cur;
}
const paintLogo = () => { const s = $$("#main>section:not([hidden]),#order,#foot").find(s => { const b = s.getBoundingClientRect(); return b.top <= 40 && b.bottom > 40; }); if (s) logo(s.id === "menu" ? "#4a2814" : getComputedStyle(s).getPropertyValue("--bg").trim()); };
addEventListener("scroll", () => requestAnimationFrame(paintLogo), { passive: true });
const logo = bg => { const own = S.logo === seed.settings.site.logo, dark = ink(bg || "#b3050b") !== "#3a0610"; $("#logo img").src = safeImg(dark && (own || S.logoLight !== seed.settings.site.logoLight) ? S.logoLight || S.logo : S.logo); $("#logo").classList.toggle("plate", !own && dark && S.logoLight === seed.settings.site.logoLight); };
$("#navBtn").onclick = () => { const o = $("#nav").classList.toggle("open"); $("#navBtn").setAttribute("aria-expanded", o); };
$("#nav").onclick = () => { $("#nav").classList.remove("open"); $("#navBtn").setAttribute("aria-expanded", false); };
document.addEventListener("keydown", e => { if (e.key === "Escape") $("#nav").classList.remove("open"); });
let rw = innerWidth; addEventListener("resize", () => { if (innerWidth === rw) return; rw = innerWidth; fitHome(); fitPoster($("#offers")); cards(); setBook(); });

/* ---------- boot ---------- */
let booted, raw = {}, sig = "";
function assemble() {
  if (!COLS.every(c => raw[c])) return; const has = raw.settings.find(s => s.id === "site"), src = has ? raw : Object.fromEntries(COLS.map(c => [c, Object.entries(seed[c]).map(([id, v]) => ({ ...v, id }))]));
  const s = JSON.stringify(src); if (s === sig) return; sig = s;
  S = { ...seed.settings.site, ...(src.settings.find(x => x.id === "site")) }; const on = a => byOrder(a).filter(x => x.visible !== false); D = { categories: on(src.categories), slides: on(src.slides), offers: on(src.offers) }; D.products = on(src.products).filter(p => D.categories.some(c => c.id === p.cat));
  drawFrame(); for (const [id, f] of Object.entries({ home: drawHome, inside: drawInside, menu: drawMenu, range: drawRange, tray: drawTray, heat: drawHeat, offers: drawOffers })) if (!document.getElementById(id).hidden) f();
  drawOrder(); drawFoot(); saveCart();
  if (!booted) { booted = true; const h = location.hash.slice(1); if (h && document.getElementById(h)) document.getElementById(h).scrollIntoView({ behavior: "instant" }); requestAnimationFrame(() => $("#boot").classList.add("gone")); }
}
await Promise.race([document.fonts.load("40px Caprasimo").catch(() => {}), new Promise(r => setTimeout(r, 2500))]);
let q; for (const c of COLS) store.watch(c, (rows, cached) => { if (cached && !rows.length) return; raw[c] = rows; clearTimeout(q); q = setTimeout(assemble, 30); }, () => { raw[c] ||= []; assemble(); });
setTimeout(() => { if (!booted) { COLS.forEach(c => raw[c] ||= []); assemble(); } }, 7000);

function openAdmin() {
  const o = document.createElement("div"); o.id = "admin"; o.innerHTML = `<div><span>Admin panel (demo)</span><button>Back to site</button></div><iframe src="admin.html" title="Admin panel"></iframe>`; document.body.append(o); document.body.style.overflow = "hidden"; $("button", o).onclick = () => { o.remove(); document.body.style.overflow = ""; };
}
