// Testy integracyjne repozytorium Prisma — wymagają DZIAŁAJĄCEJ, ODRĘBNEJ bazy
// testowej wskazanej przez DATABASE_URL_TEST (NIE tej samej, co DATABASE_URL).
//
// Uruchomienie (przykład):
//   1. docker compose up -d --wait
//   2. DATABASE_URL=$DATABASE_URL_TEST npx --no-install prisma migrate deploy
//   3. npm run test
//
// Jeśli DATABASE_URL_TEST nie jest ustawione, cały zestaw jest pomijany
// (describe.skipIf) — nie wymagamy bazy do zwykłego `npm run test` innych
// plików w tym katalogu.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client.js";
import { computeNameSortKey } from "../sortKey";

const testUrl = process.env.DATABASE_URL_TEST;
const prodUrl = process.env.DATABASE_URL;

// Zabezpieczenie: nigdy nie czyść/zapisuj do bazy, która wygląda jak baza
// produkcyjna/deweloperska (ta sama wartość co DATABASE_URL, albo bez "test"
// w nazwie/adresie).
const looksLikeTestDb =
  typeof testUrl === "string" && testUrl.length > 0 && testUrl !== prodUrl && /test/i.test(testUrl);

describe.skipIf(!looksLikeTestDb)("PrismaProductRepository (integracja)", () => {
  // Fixture w zakresie ID, który nie koliduje z 100 produktami z seeda.
  const FIXTURE_CATEGORY_CODE = "cpu";
  const FIXTURE_ID_BASE = 900001;

  let prisma: PrismaClient;

  beforeAll(async () => {
    const adapter = new PrismaPg({ connectionString: testUrl! });
    prisma = new PrismaClient({ adapter });

    // Kategoria "cpu" powinna już istnieć po migracjach+seedzie testowym;
    // jeśli nie istnieje (pusta baza testowa bez seeda), tworzymy ją tu.
    const category = await prisma.category.upsert({
      where: { code: FIXTURE_CATEGORY_CODE },
      update: {},
      create: { code: FIXTURE_CATEGORY_CODE, name: "Procesor" },
    });

    const fixtureProducts = [
      {
        id: FIXTURE_ID_BASE,
        code: "FIXTURE001",
        name: "Żubr Testowy",
        amount: 5,
        date: "2025-01-01T00:00:00.000Z",
      },
      {
        id: FIXTURE_ID_BASE + 1,
        code: "FIXTURE002",
        name: "orzeł testowy",
        amount: 0,
        date: "2026-06-01T00:00:00.000Z",
      },
      {
        id: FIXTURE_ID_BASE + 2,
        code: "FIXTURE003",
        name: "ORZEŁ TESTOWY",
        amount: 3,
        date: "2024-01-01T00:00:00.000Z",
      },
    ];

    for (const p of fixtureProducts) {
      await prisma.product.upsert({
        where: { id: p.id },
        update: {},
        create: {
          id: p.id,
          code: p.code,
          name: p.name,
          nameSortKey: computeNameSortKey(p.name),
          description: "Rekord testowy — bezpieczny do usunięcia.",
          price: 10000,
          amount: p.amount,
          date: new Date(p.date),
          image: "/images/products/cpu.svg",
          categoryId: category.id,
        },
      });
    }
  });

  afterAll(async () => {
    await prisma.product.deleteMany({
      where: { id: { gte: FIXTURE_ID_BASE, lt: FIXTURE_ID_BASE + 1000 } },
    });
    await prisma.$disconnect();
  });

  it("sortuje po nameSortKey (COLLATE \"C\") zgodnie z Buffer.compare z Lab 06", async () => {
    const rows = await prisma.product.findMany({
      where: { id: { gte: FIXTURE_ID_BASE, lt: FIXTURE_ID_BASE + 1000 } },
      orderBy: [{ nameSortKey: "asc" }, { id: "asc" }],
    });
    // "orzeł testowy"/"ORZEŁ TESTOWY" (ten sam klucz, remis -> rosnące id) < "Żubr Testowy"
    expect(rows.map((r) => r.id)).toEqual([FIXTURE_ID_BASE + 1, FIXTURE_ID_BASE + 2, FIXTURE_ID_BASE]);
  });

  it("filtruje po dostępności (amount > 0 / amount = 0)", async () => {
    const available = await prisma.product.findMany({
      where: { id: { gte: FIXTURE_ID_BASE, lt: FIXTURE_ID_BASE + 1000 }, amount: { gt: 0 } },
    });
    expect(available.map((r) => r.id).sort()).toEqual([FIXTURE_ID_BASE, FIXTURE_ID_BASE + 2]);
  });

  it("zwraca null dla nieistniejącego id (brak błędu)", async () => {
    const row = await prisma.product.findUnique({ where: { id: 999999999 } });
    expect(row).toBeNull();
  });

  it("odrzuca ujemną cenę (CHECK product_price_nonnegative)", async () => {
    await expect(
      prisma.product.update({
        where: { id: FIXTURE_ID_BASE },
        data: { price: -1 },
      }),
    ).rejects.toThrow();
  });

  it("odrzuca ujemny stan magazynowy (CHECK product_amount_nonnegative)", async () => {
    await expect(
      prisma.product.update({
        where: { id: FIXTURE_ID_BASE },
        data: { amount: -1 },
      }),
    ).rejects.toThrow();
  });

  it("odrzuca zduplikowany kod produktu (UNIQUE)", async () => {
    const category = await prisma.category.findUniqueOrThrow({ where: { code: FIXTURE_CATEGORY_CODE } });
    await expect(
      prisma.product.create({
        data: {
          id: FIXTURE_ID_BASE + 999,
          code: "FIXTURE001", // już istnieje
          name: "Duplikat kodu",
          nameSortKey: computeNameSortKey("Duplikat kodu"),
          description: "x",
          price: 100,
          amount: 1,
          date: new Date(),
          image: "/images/products/cpu.svg",
          categoryId: category.id,
        },
      }),
    ).rejects.toThrow();
  });

  it("odrzuca zapis z nieistniejącą kategorią (FOREIGN KEY)", async () => {
    await expect(
      prisma.product.create({
        data: {
          id: FIXTURE_ID_BASE + 998,
          code: "FIXTURE998",
          name: "Bez kategorii",
          nameSortKey: computeNameSortKey("Bez kategorii"),
          description: "x",
          price: 100,
          amount: 1,
          date: new Date(),
          image: "/images/products/cpu.svg",
          categoryId: 999999999,
        },
      }),
    ).rejects.toThrow();
  });

  it("blokuje usunięcie kategorii, gdy istnieją powiązane produkty (RESTRICT)", async () => {
    const category = await prisma.category.findUniqueOrThrow({ where: { code: FIXTURE_CATEGORY_CODE } });
    await expect(prisma.category.delete({ where: { id: category.id } })).rejects.toThrow();
  });

  it("zapis jest trwały — widoczny w kolejnym, niezależnym zapytaniu", async () => {
    await prisma.product.update({ where: { id: FIXTURE_ID_BASE }, data: { amount: 42 } });
    const row = await prisma.product.findUniqueOrThrow({ where: { id: FIXTURE_ID_BASE } });
    expect(row.amount).toBe(42);
  });

  it("awaria bazy odrzuca Promise zamiast zwracać null/[] (klient rozłączony)", async () => {
    const brokenAdapter = new PrismaPg({
      connectionString: "postgresql://nouser:nopass@127.0.0.1:1/nodb",
      connectionTimeoutMillis: 2000,
    });
    const brokenClient = new PrismaClient({ adapter: brokenAdapter });
    await expect(brokenClient.product.findMany()).rejects.toThrow();
    await brokenClient.$disconnect().catch(() => {});
  });
});
