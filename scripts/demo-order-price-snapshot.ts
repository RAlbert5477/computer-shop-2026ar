// Rozszerzenie "Historia zamówień": pokazuje, że zmiana AKTUALNEJ ceny
// produktu w katalogu NIE zmienia wartości już złożonych zamówień —
// OrderItem.unitPrice/lineTotal to snapshot z chwili zakupu, niezależny od
// Product.price.
//
// Użycie: npm run demo:order-snapshot
// Wymaga: część podstawowa + rozszerzenie zasiane (npm run db:seed &&
// npm run db:seed:ext).
import "dotenv/config";
import { PrismaClient } from "../lib/generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";

const ORDER_NUMBER = "ORD-2026-0001";
const PRODUCT_ID = 1;
const TEMPORARY_NEW_PRICE = 999999; // grosze — dowolna, wyraźnie inna wartość testowa

async function printOrderSnapshot(prisma: PrismaClient, label: string) {
  const order = await prisma.order.findUniqueOrThrow({
    where: { number: ORDER_NUMBER },
    include: { items: true },
  });
  const total = order.items.reduce((sum, item) => sum + item.lineTotal, 0);

  console.log(`\n--- ${label}: zamówienie ${order.number} ---`);
  for (const item of order.items) {
    console.log(
      `  ${item.productCode} (${item.productName}): ${item.quantity} x ${item.unitPrice} gr = ${item.lineTotal} gr`,
    );
  }
  console.log(`  SUMA: ${total} gr`);
  return total;
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("Brak zmiennej środowiskowej DATABASE_URL (sprawdź .env).");
  }

  const adapter = new PrismaPg({ connectionString });
  const prisma = new PrismaClient({ adapter });

  try {
    const productBefore = await prisma.product.findUniqueOrThrow({ where: { id: PRODUCT_ID } });
    console.log(`Aktualna cena produktu ${productBefore.code} w katalogu: ${productBefore.price} gr`);

    const totalBefore = await printOrderSnapshot(prisma, "PRZED zmianą ceny");

    await prisma.product.update({ where: { id: PRODUCT_ID }, data: { price: TEMPORARY_NEW_PRICE } });
    console.log(`\n>>> Zmieniono cenę produktu ${productBefore.code} w katalogu na ${TEMPORARY_NEW_PRICE} gr.`);

    const totalAfter = await printOrderSnapshot(prisma, "PO zmianie ceny");

    // Przywracamy oryginalną cenę, żeby skrypt dało się uruchomić wielokrotnie
    // bez trwałego psucia katalogu.
    await prisma.product.update({ where: { id: PRODUCT_ID }, data: { price: productBefore.price } });
    console.log(`\n>>> Przywrócono oryginalną cenę produktu ${productBefore.code} (${productBefore.price} gr).`);

    if (totalBefore !== totalAfter) {
      throw new Error(
        `Suma zamówienia zmieniła się mimo snapshotu (${totalBefore} gr -> ${totalAfter} gr) — błąd w implementacji.`,
      );
    }
    console.log("\nWYNIK: suma zamówienia NIE zmieniła się po zmianie ceny produktu w katalogu. ✔");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error("Błąd demonstracji snapshotu cen:", error);
  process.exitCode = 1;
});
