import type { PrismaClient } from "@/lib/generated/prisma/client";
import { isValidQuantity, MAX_QUANTITY } from "./validate";

export class CartError extends Error {}

export interface CartViewItem {
  id: number;
  productId: number;
  name: string;
  image: string;
  unitPrice: number;
  quantity: number;
  stock: number;
  lineTotal: number;
}

export interface CartView {
  items: CartViewItem[];
  totalGrosze: number;
}

/**
 * Warstwa dostępu do danych koszyka. Każda funkcja przyjmuje `prisma` oraz
 * `userId` JAWNIE jako argumenty (ten sam wzorzec co
 * lib/products/reserveStock.ts z Lab 08) — dzięki temu jest testowalna
 * testem integracyjnym na bazie testowej (DATABASE_URL_TEST), niezależnie
 * od tego, skąd wywołujący wziął identyfikator. W aplikacji jedynym
 * wywołującym jest lib/cart/actions.ts, który userId bierze WYŁĄCZNIE z
 * sesji (nigdy od klienta) — to właśnie oddzielny test akcji ma sprawdzać,
 * nie ten moduł.
 */

export async function getCartForUser(prisma: PrismaClient, userId: string): Promise<CartView> {
  const cart = await prisma.cart.findUnique({
    where: { userId },
    include: { items: { include: { product: true }, orderBy: { id: "asc" } } },
  });

  if (!cart) {
    return { items: [], totalGrosze: 0 };
  }

  const items: CartViewItem[] = cart.items.map((item) => ({
    id: item.id,
    productId: item.productId,
    name: item.product.name,
    image: item.product.image,
    unitPrice: item.product.price,
    quantity: item.quantity,
    stock: item.product.amount,
    lineTotal: item.quantity * item.product.price,
  }));

  const totalGrosze = items.reduce((sum, item) => sum + item.lineTotal, 0);
  return { items, totalGrosze };
}

/**
 * Dodaje jedną sztukę produktu do koszyka danego użytkownika. ATOMOWE:
 * blokuje wiersz produktu (`SELECT ... FOR UPDATE`) na czas całej transakcji,
 * więc dwa równoległe wywołania dla TEGO SAMEGO produktu i użytkownika
 * serializują się — drugie widzi już wynik pierwszego, zanim policzy nową
 * ilość. To właśnie wymusza na dwóch równoległych dodaniach: albo +2 (gdy
 * stan/limit na to pozwala), albo dokładnie jedno powodzenie i jedno
 * odrzucenie (gdy dostępna jest już tylko jedna dodatkowa sztuka) — patrz
 * __tests__/service.integration.test.ts, test "dwa równoległe addProduct".
 */
export async function addProductForUser(
  prisma: PrismaClient,
  userId: string,
  productId: number,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<{ id: number; amount: number }[]>`
      SELECT "id", "amount" FROM "Product" WHERE "id" = ${productId} FOR UPDATE
    `;
    const product = rows[0];
    if (!product) {
      throw new CartError("Produkt nie istnieje.");
    }
    if (product.amount <= 0) {
      throw new CartError("Produkt jest niedostępny.");
    }

    const cart = await tx.cart.upsert({
      where: { userId },
      update: {},
      create: { userId },
    });

    const existing = await tx.cartItem.findUnique({
      where: { cartId_productId: { cartId: cart.id, productId } },
    });

    const newQuantity = (existing?.quantity ?? 0) + 1;
    if (newQuantity > MAX_QUANTITY) {
      throw new CartError(`Osiągnięto limit ${MAX_QUANTITY} sztuk w koszyku.`);
    }
    if (newQuantity > product.amount) {
      throw new CartError("Żądana ilość przekracza aktualny stan magazynowy.");
    }

    if (existing) {
      await tx.cartItem.update({ where: { id: existing.id }, data: { quantity: newQuantity } });
    } else {
      await tx.cartItem.create({ data: { cartId: cart.id, productId, quantity: 1 } });
    }
  });
}

/**
 * Ustawia JAWNĄ ilość we własnej pozycji koszyka. Kontrola właściciela jest
 * częścią SAMEGO zapytania update (where: { id, cart: { userId } }), a nie
 * osobnym odczytem poprzedzającym bezwarunkowy zapis — cudze i nieistniejące
 * ID dają ten sam wynik (count === 0 -> CartError), bez ujawniania, które
 * z tych dwóch to było.
 */
export async function setQuantityForUser(
  prisma: PrismaClient,
  userId: string,
  itemId: number,
  quantity: number,
): Promise<void> {
  if (!isValidQuantity(quantity)) {
    throw new CartError(`Ilość musi być liczbą całkowitą od 1 do ${MAX_QUANTITY}.`);
  }

  const item = await prisma.cartItem.findFirst({
    where: { id: itemId, cart: { userId } },
    include: { product: true },
  });
  if (!item) {
    throw new CartError("Pozycja koszyka nie istnieje.");
  }
  if (quantity > item.product.amount) {
    throw new CartError("Żądana ilość przekracza aktualny stan magazynowy.");
  }

  const result = await prisma.cartItem.updateMany({
    where: { id: itemId, cart: { userId } },
    data: { quantity },
  });
  if (result.count !== 1) {
    throw new CartError("Pozycja koszyka nie istnieje.");
  }
}

/** Usuwa WYŁĄCZNIE własną pozycję koszyka — ta sama logika kontroli właściciela co wyżej. */
export async function removeItemForUser(
  prisma: PrismaClient,
  userId: string,
  itemId: number,
): Promise<void> {
  const result = await prisma.cartItem.deleteMany({
    where: { id: itemId, cart: { userId } },
  });
  if (result.count !== 1) {
    throw new CartError("Pozycja koszyka nie istnieje.");
  }
}
