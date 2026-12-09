// Rozszerzenie "Indeksy i zapytania": generuje DUŻY zestaw testowy produktów
// (domyślnie 50 000), żeby EXPLAIN (ANALYZE, BUFFERS) miało sens — przy 100
// rekordach z Lab 06/07 planer i tak wybierze sekwencyjny odczyt (to też jest
// częścią wniosku z tego rozszerzenia, patrz README).
//
// Wiersze trzymane są w odrębnym zakresie ID (>= 5 000 000), więc nie
// kolidują ze 100 produktami z części podstawowej i można je bezpiecznie
// usunąć skryptem z flagą --clean.
//
// Użycie:
//   npm run bench:seed              # wstawia 50 000 wierszy testowych
//   npm run bench:seed -- --clean   # usuwa te wiersze
//   npm run bench:seed -- --count=200000
import "dotenv/config";
import { PrismaClient } from "../lib/generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";

const BENCH_ID_START = 5_000_000;
const CATEGORY_CODES = ["cpu", "gpu", "ram", "disk"] as const;

function parseArgs() {
  const args = process.argv.slice(2);
  const clean = args.includes("--clean");
  const countArg = args.find((a) => a.startsWith("--count="));
  const count = countArg ? Number(countArg.split("=")[1]) : 50_000;
  if (!Number.isSafeInteger(count) || count <= 0) {
    throw new Error(`Nieprawidłowa wartość --count: ${countArg}`);
  }
  return { clean, count };
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("Brak zmiennej środowiskowej DATABASE_URL (sprawdź .env).");
  }

  const { clean, count } = parseArgs();
  const adapter = new PrismaPg({ connectionString });
  const prisma = new PrismaClient({ adapter });

  try {
    if (clean) {
      const result = await prisma.product.deleteMany({ where: { id: { gte: BENCH_ID_START } } });
      console.log(`Usunięto ${result.count} wierszy testowych (id >= ${BENCH_ID_START}).`);
      return;
    }

    const categories = await prisma.category.findMany({ where: { code: { in: [...CATEGORY_CODES] } } });
    if (categories.length !== CATEGORY_CODES.length) {
      throw new Error(
        "Brak wszystkich 4 kategorii w bazie — uruchom najpierw część podstawową (npm run db:seed).",
      );
    }
    const categoryIdByIndex = CATEGORY_CODES.map(
      (code) => categories.find((c) => c.code === code)!.id,
    );

    console.log(`Wstawiam ${count} wierszy testowych (id >= ${BENCH_ID_START})...`);

    // Wstawianie wsadowe przez generate_series — znacznie szybsze niż
    // $count osobnych insertów przez Prisma Client.
    await prisma.$executeRawUnsafe(`
      INSERT INTO "Product" (id, code, name, "nameSortKey", description, price, amount, date, image, "categoryId")
      SELECT
        ${BENCH_ID_START} + s AS id,
        'B' || lpad(s::text, 9, '0') AS code,
        'Produkt testowy ' || s AS name,
        lower('produkt testowy ' || s) AS "nameSortKey",
        'Rekord wygenerowany do testów wydajności (EXPLAIN) — bezpieczny do usunięcia.' AS description,
        (100 + (s % 500000))::int AS price,
        (s % 50)::int AS amount,
        (TIMESTAMP '2024-01-01' + (s % 1000) * INTERVAL '1 day') AS date,
        '/images/products/cpu.svg' AS image,
        (ARRAY[${categoryIdByIndex.join(",")}]::int[])[1 + (s % 4)] AS "categoryId"
      FROM generate_series(1, ${count}) AS s
      ON CONFLICT (id) DO NOTHING;
    `);

    const total = await prisma.product.count({ where: { id: { gte: BENCH_ID_START } } });
    console.log(`Gotowe. Wierszy testowych w bazie: ${total}.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error("Błąd generowania danych testowych:", error);
  process.exitCode = 1;
});
