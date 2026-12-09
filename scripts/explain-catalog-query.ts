// Rozszerzenie "Indeksy i zapytania": uruchamia EXPLAIN (ANALYZE, BUFFERS)
// dla zapytania katalogu odpowiadającego dokładnie temu, co buduje
// lib/products/repository.ts dla ?type=cpu&stock=available&sort=name
// (kategoria + dostępność + sortowanie po nameSortKey).
//
// Uruchom RAZ PRZED dodaniem indeksu złożonego (cofnij migrację
// 20261201122000_catalog_index albo porównaj na gałęzi sprzed niej) i RAZ PO
// (po `prisma migrate dev`), najlepiej na dużym zestawie testowym
// (scripts/bench-seed.ts) — przy 100 rekordach różnica może być niezauważalna
// i to też jest poprawny, wymagany przez lab wniosek.
//
// Użycie: npm run explain:catalog
import "dotenv/config";
import { PrismaClient } from "../lib/generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("Brak zmiennej środowiskowej DATABASE_URL (sprawdź .env).");
  }

  const adapter = new PrismaPg({ connectionString });
  const prisma = new PrismaClient({ adapter });

  try {
    const category = await prisma.category.findUniqueOrThrow({ where: { code: "cpu" } });

    const rows = await prisma.$queryRawUnsafe<{ "QUERY PLAN": string }[]>(`
      EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT)
      SELECT "id", "code", "name", "price", "amount", "date", "image", "categoryId"
      FROM "Product"
      WHERE "categoryId" = ${category.id} AND "amount" > 0
      ORDER BY "nameSortKey" ASC, "id" ASC;
    `);

    console.log(`Plan zapytania: katalog, type=cpu (categoryId=${category.id}), stock=available, sort=name\n`);
    for (const row of rows) {
      console.log(row["QUERY PLAN"]);
    }
    console.log(
      "\nZapisz ten wynik (przed i po dodaniu indeksu Product_categoryId_amount_idx) do README, sekcja " +
        '"Indeksy i zapytania (EXPLAIN)".',
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error("Błąd EXPLAIN:", error);
  process.exitCode = 1;
});
