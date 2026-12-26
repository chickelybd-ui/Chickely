// Starter content. Everything here can be changed from the admin panel.
const keyed = (rows, f) => Object.fromEntries(rows.map((r, i) => { const { id, ...v } = f(r); return [id, { ...v, order: i + 1 }]; }));
const I = n => `img/${n}.webp`;
const RED = "#b3050b", GOLD = "#eb9a13", PINK = "#f3a3a0", GREEN = "#0d7440", CREAM = "#fff1d6", DARK = "#3a0610", WHITE = "#ffffff", BLUE = "#12678c", MINT = "#bfe5c0";

const categories = keyed([
  ["chicken", "Crispy chicken", RED, "bucket", "Double dipped, fried to order."],
  ["burgers", "Burgers", PINK, "burger", "Thick fillet, soft bun, no shortcuts."],
  ["sides", "Fries & dips", GOLD, "fries", "Made to be stolen from your plate."],
  ["drinks", "Cold drinks", BLUE, "cola", "For when the spice catches up."],
  ["combos", "Combos", GREEN, "combo-family", "A full table for less."]
], ([id, name, color, img, line]) => ({ id, name, color, img: I(img), line, visible: true }));

const products = keyed([
  ["family-bucket", "chicken", "Family Bucket", "Eight pieces, legs and thighs, in one hot bucket.", 950, 1080, 1240, "bucket", GOLD, true],
  ["crispy-drum", "chicken", "Crispy Drum", "One leg, double dipped, with a crust that cracks.", 120, 0, 140, "drumstick", WHITE, true],
  ["fire-wings", "chicken", "Fire Wings", "Six wings tossed in red chilli glaze.", 240, 0, 260, "wings", DARK, true],
  ["tenders", "chicken", "Crispy Tenders", "Five long strips of breast. Dip them.", 260, 0, 250, "tenders", PINK, true],
  ["big-thigh", "chicken", "Big Thigh", "The juiciest piece on the menu.", 150, 0, 190, "thigh", WHITE, true],
  ["nuggets", "chicken", "Nuggets", "Eight golden bites.", 220, 0, 200, "nuggets", GREEN, true],
  ["double-decker", "burgers", "Double Decker", "Two fillets, double cheese, two rounds of lettuce.", 340, 0, 420, "double", RED, true],
  ["classic", "burgers", "Chickely Classic", "Crispy fillet, cheese, tomato, garlic mayo.", 220, 0, 290, "burger", WHITE, true],
  ["masala-fries", "sides", "Masala Fries", "Hot, salted, and dusted with our masala.", 120, 0, 160, "fries", RED, true],
  ["three-dips", "sides", "Three Dips", "Garlic mayo, chilli ketchup, smoky cheese.", 90, 0, 120, "dips", WHITE, true],
  ["cola", "drinks", "Chickely Cola", "Ice cold, 330 ml.", 60, 0, 350, "cola", CREAM, true],
  ["lemon", "drinks", "Chickely Lemon", "Sharp and fizzy, 330 ml.", 60, 0, 350, "lemon", MINT, true],
  ["solo-box", "combos", "Solo Box", "Classic burger, masala fries and a cola.", 360, 400, 800, "combo-solo", WHITE, false],
  ["wing-night", "combos", "Wing Night", "Six fire wings, three dips and a lemon.", 350, 390, 730, "combo-wings", GOLD, false],
  ["for-two", "combos", "Box for Two", "Two burgers, big fries, two cold cans.", 720, 800, 1570, "combo-duo", PINK, false],
  ["full-house", "combos", "Full House", "Family bucket, nuggets, fries, dips, two cans.", 1350, 1500, 2420, "combo-family", CREAM, false]
], ([id, cat, name, desc, price, old, weight, img, color, tray]) => ({ id, cat, name, desc, price, old, weight, img: I(img), color, tray, visible: true, stock: true }));

const slides = keyed([
  ["bucket", "Bucket", RED, CREAM, "full-house", ["bucket", "fries", "cola", "nuggets"]],
  ["double", "Double", GOLD, RED, "double-decker", ["double", "fries", "lemon", "dips"]],
  ["fire", "Fire", DARK, "#ff9500", "wing-night", ["wings", "drumstick", "lemon", "dips"]],
  ["crispy", "Crispy", GREEN, CREAM, "tenders", ["drumstick", "thigh", "cola", "tenders"]]
], ([id, word, bg, color, product, imgs]) => ({ id, word, bg, color, product, imgs: imgs.map(I), visible: true }));

const offers = keyed([
  ["friday-table", "Friday Table", "Full House for the whole family, every Friday.", 1250, 1500, 2420, GREEN, "#ffc21f", ["combo-family"]],
  ["two-hands", "Two Hands", "Double Decker with masala fries and a cold cola.", 450, 520, 930, PINK, RED, ["double", "fries", "cola"]],
  ["wing-it", "Wing It", "Twelve fire wings, three dips, one lemon.", 560, 630, 990, "#7c0308", "#ff9500", ["wings", "dips", "lemon"]]
], ([id, word, desc, price, old, weight, bg, color, imgs]) => ({ id, word, desc, price, old, weight, bg, color, imgs: imgs.map(I), visible: true }));

const settings = { site: {
  name: "Chickely", logo: "img/logo.svg", logoLight: "img/logo-light.svg", currency: "৳", open: true,
  closedNote: "The kitchen is closed right now. Come back soon.",
  phone: "01XXXXXXXXX", whatsapp: "", address: "Your shop address, Dhaka", hours: "Every day, 11 am to 11 pm",
  facebook: "", instagram: "", mapUrl: "", minOrder: 0, delivery: true, pickup: true,
  zones: [{ name: "Near the shop", fee: 40 }, { name: "Rest of the city", fee: 80 }],
  cod: true, bkash: "", nagad: "",
  sections: [
    { id: "home", label: "Home", show: true }, { id: "inside", label: "Inside", show: true }, { id: "menu", label: "Menu", show: true },
    { id: "range", label: "Range", show: true }, { id: "tray", label: "Fill a tray", show: true }, { id: "heat", label: "Heat", show: true },
    { id: "offers", label: "Offers", show: true }
  ],
  insideTitle: "Eight layers of crunch.", insideText: "Scroll to pull the Classic apart. Every part is made fresh, then stacked by hand.", insideProduct: "classic", insideBg: PINK,
  layers: ["Soft toasted bun", "Garlic mayo", "Crisp lettuce", "Fresh tomato", "Melted cheese", "Fried chicken fillet", "More lettuce", "Bun base"].map(t => ({ text: t })),
  menuNote: "Tap a dish to add it.",
  rangeNote: "Pick anything. It goes straight to your order.",
  trayTitle: "Fill the tray.", trayText: "Tap something and it drops. The scale does the maths.", trayBg: GOLD,
  heatTitle: "How brave are you?", heatText: "Same drumstick, five moods. Your pick goes to the kitchen with the order.", heatProduct: "crispy-drum",
  heats: [
    { name: "Mild", text: "Pepper and garlic. Safe for the little ones.", bg: "#0d7440" }, { name: "Warm", text: "A tickle at the back of the throat.", bg: "#d9860b" },
    { name: "Hot", text: "Green chilli in the batter. Keep a cola close.", bg: "#d4500c" }, { name: "Fire", text: "Red chilli glaze, twice.", bg: "#b3050b" },
    { name: "Naga", text: "Naga morich. You asked for it.", bg: "#3a0610" }
  ],
  orderTitle: "Where is it going?", footerLine: "Go on, throw the food around. Then order some.", footerBg: "#f6d9a4"
} };
export const seed = { settings, categories, products, slides, offers };
export const LIBRARY = ["bucket", "drumstick", "thigh", "wings", "tenders", "nuggets", "burger", "double", "fries", "dips", "cola", "lemon", "combo-solo", "combo-wings", "combo-duo", "combo-family", "bag"].map(I);
