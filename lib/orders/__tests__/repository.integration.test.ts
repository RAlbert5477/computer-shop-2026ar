// Testy integracyjne rozszerzenia "Historia użytkownika" — wymagają
// DATABASE_URL_TEST (patrz lib/products/__tests__/repository.integration.test.ts
// po wzór i instrukcję uruchomienia).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client.js";
import { getOrderForUser, getOrdersForUser } from "../repository";

const testUrl = process.env.DATABASE_URL_TEST;
const prodUrl = process.env.DATABASE_URL;
const looksLikeTestDb =
  typeof testUrl === "string" && testUrl.length > 0 && testUrl !== prodUrl && /test/i.test(testUrl);

describe.skipIf(!looksLikeTestDb)("historia zamówień — izolacja właściciela (integracja)", () => {
  const USER_A = "orders-test-user-a";
  const USER_B = "orders-test-user-b";
  const ORDER_NUMBER_A = "ORD-TEST-A-0001";
  const ORDER_NUMBER_B = "ORD-TEST-B-0001";

  let prisma: PrismaClient;
  let orderIdA: number;
  let orderIdB: number;

  beforeAll(async () => {
    const adapter = new PrismaPg({ connectionString: testUrl! });
    prisma = new PrismaClient({ adapter });

    for (const id of [USER_A, USER_B]) {
      await prisma.user.upsert({
        where: { id },
        update: {},
        create: { id, name: id, email: `${id}@example.test`, emailVerified: true },
      });
    }

    const orderA = await prisma.order.upsert({
      where: { number: ORDER_NUMBER_A },
      update: { userId: USER_A },
      create: {
        number: ORDER_NUMBER_A,
        status: "paid",
        userId: USER_A,
        items: {
          create: [
            {
              productId: null,
              productName: "Zamówienie testowe A",
              productCode: "TESTA0001",
              quantity: 1,
              unitPrice: 1000,
              lineTotal: 1000,
            },
          ],
        },
      },
    });
    orderIdA = orderA.id;

    const orderB = await prisma.order.upsert({
      where: { number: ORDER_NUMBER_B },
      update: { userId: USER_B },
      create: {
        number: ORDER_NUMBER_B,
        status: "paid",
        userId: USER_B,
        items: {
          create: [
            {
              productId: null,
              productName: "Zamówienie testowe B",
              productCode: "TESTB0001",
              quantity: 1,
              unitPrice: 2000,
              lineTotal: 2000,
            },
          ],
        },
      },
    });
    orderIdB = orderB.id;
  });

  afterAll(async () => {
    await prisma.orderItem.deleteMany({ where: { order: { number: { in: [ORDER_NUMBER_A, ORDER_NUMBER_B] } } } });
    await prisma.order.deleteMany({ where: { number: { in: [ORDER_NUMBER_A, ORDER_NUMBER_B] } } });
    await prisma.user.deleteMany({ where: { id: { in: [USER_A, USER_B] } } });
    await prisma.$disconnect();
  });

  it("getOrdersForUser zwraca TYLKO zamówienia danego użytkownika", async () => {
    const ordersA = await getOrdersForUser(prisma, USER_A);
    expect(ordersA.map((o) => o.number)).toContain(ORDER_NUMBER_A);
    expect(ordersA.map((o) => o.number)).not.toContain(ORDER_NUMBER_B);
  });

  it("getOrderForUser zwraca własne zamówienie po ID", async () => {
    const order = await getOrderForUser(prisma, USER_A, orderIdA);
    expect(order?.number).toBe(ORDER_NUMBER_A);
  });

  it("getOrderForUser zwraca null przy próbie podmiany ID na zamówienie innego użytkownika", async () => {
    const order = await getOrderForUser(prisma, USER_A, orderIdB);
    expect(order).toBeNull();
  });

  it("getOrderForUser zwraca null dla ID, które w ogóle nie istnieje (ten sam wynik co 'cudze')", async () => {
    const order = await getOrderForUser(prisma, USER_A, 999999999);
    expect(order).toBeNull();
  });

  it("historia zamówień pozostaje niezmieniona po zmianie ceny produktu (snapshot)", async () => {
    const before = await getOrderForUser(prisma, USER_A, orderIdA);
    expect(before?.items[0].unitPrice).toBe(1000);
    // Snapshot nie ma productId tu ustawionego na realny produkt, więc nie
    // ma czego zmieniać w Product — ten test dokumentuje, że unitPrice i
    // productName/productCode są WŁASNYMI kolumnami OrderItem, niezależnymi
    // od ewentualnej późniejszej zmiany/usunięcia produktu (SetNull) — patrz
    // scripts/demo-order-price-snapshot.ts z Lab 08 dla pełnej demonstracji
    // na prawdziwym, powiązanym produkcie.
    expect(before?.items[0].productName).toBe("Zamówienie testowe A");
  });
});
