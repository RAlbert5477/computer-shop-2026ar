// Uruchamiane jawnie przez: npx --no-install prisma db seed  (albo: npm run db:seed)
//
// Ładuje i waliduje dane z Lab 06 (data/products.json), a następnie zapisuje
// 4 kategorie i 100 produktów do bazy przez upsert — powtarzalnie, bez
// duplikatów, w jednej transakcji (błąd w trakcie importu nie zostawia
// częściowo zaimportowanego katalogu). Ten skrypt tworzy WŁASNEGO klienta
// Prisma (nie importuje modułu chronionego przez "server-only") i zamyka go
// w finally.
import "dotenv/config";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "../lib/generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";
import { validateProducts } from "../lib/products/validate.js";
import { computeNameSortKey } from "../lib/products/sortKey.js";
import { CATEGORY_LABELS } from "../lib/products/format.js";
import type { ProductType } from "../lib/products/types.js";

const CATEGORY_ORDER: ProductType[] = ["cpu", "gpu", "ram", "disk"];

async function loadSourceProducts() {
  const dataPath = path.join(process.cwd(), "data", "products.json");
  const raw = await readFile(dataPath, "utf8");
  const parsed: unknown = JSON.parse(raw);
  // Ta sama walidacja kształtu danych co w Lab 06 — plik JSON jest teraz
  // źródłem IMPORTU i testów, a nie źródłem odczytu działającego sklepu.
  return validateProducts(parsed);
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("Brak zmiennej środowiskowej DATABASE_URL (sprawdź .env).");
  }

  const products = await loadSourceProducts();

  const adapter = new PrismaPg({ connectionString });
  const prisma = new PrismaClient({ adapter });

  try {
    await prisma.$transaction(async (tx) => {
      const categoryIdByCode = new Map<ProductType, number>();

      for (const code of CATEGORY_ORDER) {
        const category = await tx.category.upsert({
          where: { code },
          update: { name: CATEGORY_LABELS[code] },
          create: { code, name: CATEGORY_LABELS[code] },
        });
        categoryIdByCode.set(code, category.id);
      }

      for (const product of products) {
        const categoryId = categoryIdByCode.get(product.type);
        if (categoryId === undefined) {
          throw new Error(`Nieznana kategoria produktu id=${product.id}: ${product.type}`);
        }

        await tx.product.upsert({
          where: { id: product.id },
          update: {
            code: product.code,
            name: product.name,
            nameSortKey: computeNameSortKey(product.name),
            description: product.description,
            price: product.price,
            amount: product.amount,
            date: new Date(product.date),
            image: product.image,
            categoryId,
          },
          create: {
            id: product.id,
            code: product.code,
            name: product.name,
            nameSortKey: computeNameSortKey(product.name),
            description: product.description,
            price: product.price,
            amount: product.amount,
            date: new Date(product.date),
            image: product.image,
            categoryId,
          },
        });
      }
    });

    const categoryCount = await prisma.category.count();
    const productCount = await prisma.product.count();
    console.log(`Seed zakończony: ${categoryCount} kategorii, ${productCount} produktów.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error("Błąd seeda:", error);
  process.exitCode = 1;
});
