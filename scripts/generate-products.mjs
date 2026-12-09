// Deterministyczny generator 100 produktów.
// Uruchomienie: node scripts/generate-products.mjs  (albo: npm run generate:products)
import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";

const SEED = 20261118;
const COUNT = 100;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(SEED);
const randInt = (min, max) => min + Math.floor(rand() * (max - min + 1));
const pick = (arr) => arr[randInt(0, arr.length - 1)];

const CODE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
function randomCode() {
  let code = "";
  for (let i = 0; i < 10; i++) code += CODE_CHARS[randInt(0, CODE_CHARS.length - 1)];
  return code;
}

const CATEGORIES = [
  {
    type: "cpu",
    image: "/images/products/cpu.svg",
    priceRange: [60000, 320000],
    names: [
      "Procesor Orzeł X9",
      "procesor błyskawica turbo",
      "PROCESOR ŻUBR PRO",
      "Procesor Słoń Mocy",
      "Procesor Wąż Ognia",
    ],
  },
  {
    type: "gpu",
    image: "/images/products/gpu.svg",
    priceRange: [80000, 900000],
    names: [
      "Karta graficzna Żmija RTX",
      "KARTA GRAFICZNA KOMETA",
      "Karta graficzna Błękit Nieba",
      "karta graficzna iskra",
      "Karta graficzna Róża Wiatrów",
    ],
  },
  {
    type: "ram",
    image: "/images/products/ram.svg",
    priceRange: [15000, 60000],
    names: [
      "Pamięć RAM Błyskawica",
      "PAMIĘĆ RAM ŚNIEŻKA",
      "Pamięć RAM Ćma Nocna",
      "pamięć ram żagiel",
      "Pamięć RAM Łuna",
    ],
  },
  {
    type: "disk",
    image: "/images/products/disk.svg",
    priceRange: [25000, 150000],
    names: [
      "Dysk SSD Łowca",
      "DYSK SSD KRECIK",
      "Dysk SSD Żuraw",
      "dysk ssd świt",
      "Dysk SSD Ćwiek",
    ],
  },
];

function randomDescription(type) {
  const extras = [
    "Model testowy wygenerowany na potrzeby laboratorium.",
    "Dane demonstracyjne — nie reprezentują rzeczywistej oferty.",
    "Pozycja używana do weryfikacji katalogu.",
  ];
  return `${type.toUpperCase()}: ${pick(extras)}`;
}

function randomDate() {
  const start = Date.UTC(2024, 0, 1, 0, 0, 0);
  const end = Date.UTC(2026, 10, 18, 23, 59, 59);
  const timestamp = start + Math.floor(rand() * (end - start));
  return new Date(timestamp).toISOString();
}

const usedCodes = new Set();
function uniqueCode() {
  let code = randomCode();
  while (usedCodes.has(code)) code = randomCode();
  usedCodes.add(code);
  return code;
}

const products = [];
for (let i = 1; i <= COUNT; i++) {
  const category = CATEGORIES[(i - 1) % CATEGORIES.length];
  const amount = i % 9 === 0 ? 0 : randInt(0, 40); // część produktów ma zerowy stan
  products.push({
    id: i,
    code: uniqueCode(),
    name: pick(category.names),
    type: category.type,
    price: randInt(category.priceRange[0], category.priceRange[1]),
    amount,
    description: randomDescription(category.type),
    date: randomDate(),
    image: category.image,
  });
}

// Wymagane: co najmniej dwie identyczne nazwy z różnymi ID (ta sama kategoria).
products[4].name = products[0].name;

const outputPath = path.join(process.cwd(), "data", "products.json");
await mkdir(path.dirname(outputPath), { recursive: true });
await writeFile(outputPath, JSON.stringify(products, null, 2), "utf8");

console.log(`Zapisano ${products.length} produktów do ${outputPath}`);
