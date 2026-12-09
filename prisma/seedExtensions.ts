// Seed ROZSZERZEŃ Lab 08 (rozdział 10: model koszyka + historia zamówień).
// Celowo ODDZIELONY od prisma/seed.ts (część podstawowa) — rozszerzenia są
// opcjonalne i nie powinny być wymagane do zaliczenia samej części
// podstawowej. Wymaga, by część podstawowa była już zasiana (potrzebuje
// istniejących produktów o id 1..6).
//
// Uruchomienie:  npm run db:seed:ext   (tsx prisma/seedExtensions.ts)
import "dotenv/config";
import { PrismaClient } from "../lib/generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";

const DEMO_USER_ID = "user-demo-1";

interface DemoOrderItemInput {
  productId: number;
  quantity: number;
}

interface DemoOrderInput {
  number: string;
  status: "pending" | "paid" | "shipped" | "completed" | "cancelled";
  items: DemoOrderItemInput[];
}

// Cztery DETERMINISTYCZNE zamówienia (stałe numery -> bezpieczne do ponownego
// uruchomienia seeda bez duplikatów).
const DEMO_ORDERS: DemoOrderInput[] = [
  { number: "ORD-2026-0001", status: "paid", items: [{ productId: 1, quantity: 1 }, { productId: 2, quantity: 2 }] },
  { number: "ORD-2026-0002", status: "completed", items: [{ productId: 3, quantity: 1 }] },
  { number: "ORD-2026-0003", status: "pending", items: [{ productId: 4, quantity: 3 }] },
  { number: "ORD-2026-0004", status: "cancelled", items: [{ productId: 5, quantity: 1 }, { productId: 6, quantity: 2 }] },
];

const DEMO_CART_ITEMS: DemoOrderItemInput[] = [
  { productId: 1, quantity: 2 },
  { productId: 5, quantity: 1 },
];

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("Brak zmiennej środowiskowej DATABASE_URL (sprawdź .env).");
  }

  const adapter = new PrismaPg({ connectionString });
  const prisma = new PrismaClient({ adapter });

  try {
    // Fikcyjny użytkownik zgodny z polami Better Auth — bez hasła, bo to
    // rozszerzenie NIE wymaga jeszcze logowania.
    const user = await prisma.user.upsert({
      where: { id: DEMO_USER_ID },
      update: { name: "Jan Kowalski", email: "jan.kowalski@example.com", emailVerified: true },
      create: {
        id: DEMO_USER_ID,
        name: "Jan Kowalski",
        email: "jan.kowalski@example.com",
        emailVerified: true,
        image: null,
      },
    });

    // --- Koszyk ---------------------------------------------------------
    const cart = await prisma.cart.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id },
    });

    for (const item of DEMO_CART_ITEMS) {
      await prisma.cartItem.upsert({
        where: { cartId_productId: { cartId: cart.id, productId: item.productId } },
        update: { quantity: item.quantity },
        create: { cartId: cart.id, productId: item.productId, quantity: item.quantity },
      });
    }
    console.log(`Koszyk użytkownika ${user.email}: ${DEMO_CART_ITEMS.length} pozycji.`);

    // --- Zamówienia (snapshot cen z CHWILI zakupu) -----------------------
    let createdCount = 0;
    let skippedCount = 0;

    for (const orderInput of DEMO_ORDERS) {
      const existing = await prisma.order.findUnique({ where: { number: orderInput.number } });
      if (existing) {
        skippedCount++;
        continue;
      }

      const products = await prisma.product.findMany({
        where: { id: { in: orderInput.items.map((i) => i.productId) } },
      });
      const productById = new Map(products.map((p) => [p.id, p]));

      await prisma.order.create({
        data: {
          number: orderInput.number,
          status: orderInput.status,
          userId: user.id,
          items: {
            create: orderInput.items.map((item) => {
              const product = productById.get(item.productId);
              if (!product) {
                throw new Error(
                  `Produkt id=${item.productId} nie istnieje — uruchom najpierw część podstawową (npm run db:seed).`,
                );
              }
              return {
                productId: product.id,
                productName: product.name,
                productCode: product.code,
                quantity: item.quantity,
                unitPrice: product.price,
                lineTotal: item.quantity * product.price,
              };
            }),
          },
        },
      });
      createdCount++;
    }

    console.log(`Zamówienia: utworzono ${createdCount}, pominięto (już istniały) ${skippedCount}.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error("Błąd seeda rozszerzeń:", error);
  process.exitCode = 1;
});
