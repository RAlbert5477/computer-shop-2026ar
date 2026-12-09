// Rozszerzenie "Zapis współbieżny": demonstracja atomowej rezerwacji stanu
// magazynowego. Tworzy fikcyjny produkt testowy z JEDNĄ sztuką na stanie,
// po czym uruchamia DWIE RÓWNOCZESNE próby zarezerwowania tej ostatniej
// sztuki — dokładnie jedna ma się udać.
//
// Działa na odrębnych danych testowych (fikcyjny produkt o wysokim ID,
// bezpiecznym względem 100 realnych produktów z seeda) i NIE wymaga modeli
// koszyka ani zamówień.
//
// Użycie: npm run demo:concurrency
import "dotenv/config";
import { PrismaClient } from "../lib/generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";
import { reserveStock } from "../lib/products/reserveStock.js";

const FIXTURE_PRODUCT_ID = 900100;
const FIXTURE_PRODUCT_CODE = "CONCTEST01";

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("Brak zmiennej środowiskowej DATABASE_URL (sprawdź .env).");
  }

  const adapter = new PrismaPg({ connectionString });
  const prisma = new PrismaClient({ adapter });

  try {
    // Dowolna istniejąca kategoria (po części podstawowej Lab 08 "cpu" zawsze istnieje).
    const category = await prisma.category.findUniqueOrThrow({ where: { code: "cpu" } });

    await prisma.product.upsert({
      where: { id: FIXTURE_PRODUCT_ID },
      update: { amount: 1 },
      create: {
        id: FIXTURE_PRODUCT_ID,
        code: FIXTURE_PRODUCT_CODE,
        name: "Produkt testowy (zapis współbieżny)",
        nameSortKey: "produkt testowy (zapis współbieżny)",
        description: "Rekord testowy — bezpieczny do usunięcia.",
        price: 1,
        amount: 1,
        date: new Date(),
        image: "/images/products/cpu.svg",
        categoryId: category.id,
      },
    });

    console.log(`Produkt testowy ${FIXTURE_PRODUCT_ID}: stan początkowy = 1 szt.`);
    console.log("Uruchamiam dwie równoczesne próby rezerwacji ostatniej sztuki...");

    const [resultA, resultB] = await Promise.all([
      reserveStock(prisma, FIXTURE_PRODUCT_ID, 1),
      reserveStock(prisma, FIXTURE_PRODUCT_ID, 1),
    ]);

    console.log("Próba A:", resultA.success ? "UDANA" : "ODRZUCONA", resultA);
    console.log("Próba B:", resultB.success ? "UDANA" : "ODRZUCONA", resultB);

    const successCount = [resultA, resultB].filter((r) => r.success).length;
    if (successCount !== 1) {
      throw new Error(
        `Oczekiwano DOKŁADNIE jednej udanej rezerwacji, udanych było: ${successCount}. ` +
          "To oznacza błąd w logice rezerwacji (możliwy oversell).",
      );
    }

    const finalProduct = await prisma.product.findUniqueOrThrow({ where: { id: FIXTURE_PRODUCT_ID } });
    console.log(`\nWYNIK: dokładnie jedna rezerwacja się udała. Stan końcowy = ${finalProduct.amount} szt. ✔`);
  } finally {
    // Sprzątanie fixture'a — bezpieczne, bo to produkt testowy spoza zakresu seeda.
    await prisma.product.deleteMany({ where: { id: FIXTURE_PRODUCT_ID } });
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error("Błąd demonstracji zapisu współbieżnego:", error);
  process.exitCode = 1;
});
