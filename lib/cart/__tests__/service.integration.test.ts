// Testy integracyjne warstwy danych koszyka — wymagają DZIAŁAJĄCEJ, ODRĘBNEJ
// bazy testowej wskazanej przez DATABASE_URL_TEST (patrz
// lib/products/__tests__/repository.integration.test.ts po wzór i instrukcję
// uruchomienia). Ta warstwa przyjmuje userId JAWNIE jako argument — NIE
// dowodzi to, skąd serwer wziął tożsamość (to sprawdza osobna, pisemna
// weryfikacja lib/cart/actions.ts opisana w README, bo wymaga prawdziwej
// sesji HTTP, której nie da się tu wywołać bez działającego serwera Next.js).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client.js";
import { computeNameSortKey } from "../../products/sortKey";
import {
  addProductForUser,
  CartError,
  getCartForUser,
  removeItemForUser,
  setQuantityForUser,
} from "../service";

const testUrl = process.env.DATABASE_URL_TEST;
const prodUrl = process.env.DATABASE_URL;
const looksLikeTestDb =
  typeof testUrl === "string" && testUrl.length > 0 && testUrl !== prodUrl && /test/i.test(testUrl);

describe.skipIf(!looksLikeTestDb)("koszyk — warstwa danych (integracja)", () => {
  const FIXTURE_CATEGORY_CODE = "cpu";
  const FIXTURE_PRODUCT_ID = 910001; // dużo wolny stan (10 szt.)
  const FIXTURE_PRODUCT_LOW_STOCK_ID = 910002; // dokładnie 1 szt. — test "dwa równoległe addProduct"
  const FIXTURE_PRODUCT_UNAVAILABLE_ID = 910003; // 0 szt.
  const USER_A = "cart-test-user-a";
  const USER_B = "cart-test-user-b";

  let prisma: PrismaClient;

  beforeAll(async () => {
    const adapter = new PrismaPg({ connectionString: testUrl! });
    prisma = new PrismaClient({ adapter });

    const category = await prisma.category.upsert({
      where: { code: FIXTURE_CATEGORY_CODE },
      update: {},
      create: { code: FIXTURE_CATEGORY_CODE, name: "Procesor" },
    });

    for (const [id, amount] of [
      [FIXTURE_PRODUCT_ID, 10],
      [FIXTURE_PRODUCT_LOW_STOCK_ID, 1],
      [FIXTURE_PRODUCT_UNAVAILABLE_ID, 0],
    ] as const) {
      await prisma.product.upsert({
        where: { id },
        update: { amount },
        create: {
          id,
          code: `CARTFIX${id}`.slice(0, 10),
          name: `Produkt testowy koszyka ${id}`,
          nameSortKey: computeNameSortKey(`Produkt testowy koszyka ${id}`),
          description: "Rekord testowy — bezpieczny do usunięcia.",
          price: 1000,
          amount,
          date: new Date("2025-01-01T00:00:00.000Z"),
          image: "/images/products/cpu.svg",
          categoryId: category.id,
        },
      });
    }

    for (const id of [USER_A, USER_B]) {
      await prisma.user.upsert({
        where: { id },
        update: {},
        create: { id, name: id, email: `${id}@example.test`, emailVerified: true },
      });
    }
  });

  beforeEach(async () => {
    await prisma.cartItem.deleteMany({ where: { cart: { userId: { in: [USER_A, USER_B] } } } });
    await prisma.cart.deleteMany({ where: { userId: { in: [USER_A, USER_B] } } });
    await prisma.product.update({ where: { id: FIXTURE_PRODUCT_LOW_STOCK_ID }, data: { amount: 1 } });
  });

  afterAll(async () => {
    await prisma.cartItem.deleteMany({ where: { cart: { userId: { in: [USER_A, USER_B] } } } });
    await prisma.cart.deleteMany({ where: { userId: { in: [USER_A, USER_B] } } });
    await prisma.product.deleteMany({
      where: { id: { in: [FIXTURE_PRODUCT_ID, FIXTURE_PRODUCT_LOW_STOCK_ID, FIXTURE_PRODUCT_UNAVAILABLE_ID] } },
    });
    await prisma.user.deleteMany({ where: { id: { in: [USER_A, USER_B] } } });
    await prisma.$disconnect();
  });

  it("addProduct tworzy koszyk i pozycję przy pierwszym dodaniu", async () => {
    await addProductForUser(prisma, USER_A, FIXTURE_PRODUCT_ID);
    const view = await getCartForUser(prisma, USER_A);
    expect(view.items).toHaveLength(1);
    expect(view.items[0].quantity).toBe(1);
  });

  it("addProduct zwiększa ilość istniejącej pozycji o 1", async () => {
    await addProductForUser(prisma, USER_A, FIXTURE_PRODUCT_ID);
    await addProductForUser(prisma, USER_A, FIXTURE_PRODUCT_ID);
    const view = await getCartForUser(prisma, USER_A);
    expect(view.items[0].quantity).toBe(2);
  });

  it("addProduct odrzuca produkt niedostępny (amount = 0)", async () => {
    await expect(addProductForUser(prisma, USER_A, FIXTURE_PRODUCT_UNAVAILABLE_ID)).rejects.toThrow(CartError);
  });

  it("dwa równoległe addProduct na tej samej, OSTATNIEJ sztuce: jedno powodzenie, jedno odrzucenie", async () => {
    const results = await Promise.allSettled([
      addProductForUser(prisma, USER_A, FIXTURE_PRODUCT_LOW_STOCK_ID),
      addProductForUser(prisma, USER_A, FIXTURE_PRODUCT_LOW_STOCK_ID),
    ]);
    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);

    const view = await getCartForUser(prisma, USER_A);
    expect(view.items[0].quantity).toBe(1);
  });

  it("dwa równoległe addProduct na produkcie z wystarczającym stanem: +2 łącznie", async () => {
    await Promise.all([
      addProductForUser(prisma, USER_A, FIXTURE_PRODUCT_ID),
      addProductForUser(prisma, USER_A, FIXTURE_PRODUCT_ID),
    ]);
    const view = await getCartForUser(prisma, USER_A);
    expect(view.items[0].quantity).toBe(2);
  });

  it("setQuantity odrzuca cudzą pozycję koszyka (User A nie zmieni pozycji User B)", async () => {
    await addProductForUser(prisma, USER_B, FIXTURE_PRODUCT_ID);
    const viewB = await getCartForUser(prisma, USER_B);
    const itemId = viewB.items[0].id;

    await expect(setQuantityForUser(prisma, USER_A, itemId, 5)).rejects.toThrow(CartError);

    const viewBAfter = await getCartForUser(prisma, USER_B);
    expect(viewBAfter.items[0].quantity).toBe(1); // niezmienione
  });

  it("removeItem odrzuca cudzą pozycję koszyka (User A nie usunie pozycji User B)", async () => {
    await addProductForUser(prisma, USER_B, FIXTURE_PRODUCT_ID);
    const viewB = await getCartForUser(prisma, USER_B);
    const itemId = viewB.items[0].id;

    await expect(removeItemForUser(prisma, USER_A, itemId)).rejects.toThrow(CartError);

    const viewBAfter = await getCartForUser(prisma, USER_B);
    expect(viewBAfter.items).toHaveLength(1); // niezmienione, nie usunięte
  });

  it("setQuantity odrzuca ilość przekraczającą aktualny stan magazynowy", async () => {
    await addProductForUser(prisma, USER_A, FIXTURE_PRODUCT_ID); // stan = 10
    const view = await getCartForUser(prisma, USER_A);
    await expect(setQuantityForUser(prisma, USER_A, view.items[0].id, 11)).rejects.toThrow(CartError);
  });

  it("setQuantity odrzuca wartości spoza 1..99 (CHECK po stronie bazy jako druga linia obrony)", async () => {
    await addProductForUser(prisma, USER_A, FIXTURE_PRODUCT_ID);
    const view = await getCartForUser(prisma, USER_A);
    await expect(setQuantityForUser(prisma, USER_A, view.items[0].id, 0)).rejects.toThrow(CartError);
    await expect(setQuantityForUser(prisma, USER_A, view.items[0].id, 100)).rejects.toThrow(CartError);
  });

  it("CHECK bazy odrzuca ilość spoza 1..99 nawet przy zapisie z pominięciem walidacji serwisu", async () => {
    await addProductForUser(prisma, USER_A, FIXTURE_PRODUCT_ID);
    const view = await getCartForUser(prisma, USER_A);
    await expect(
      prisma.cartItem.update({ where: { id: view.items[0].id }, data: { quantity: 0 } }),
    ).rejects.toThrow();
  });

  it("getCartForUser zwraca pusty koszyk, gdy użytkownik jeszcze go nie ma", async () => {
    const view = await getCartForUser(prisma, USER_A);
    expect(view).toEqual({ items: [], totalGrosze: 0 });
  });
});
