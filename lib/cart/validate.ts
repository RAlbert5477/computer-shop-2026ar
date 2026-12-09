export const MIN_QUANTITY = 1;
export const MAX_QUANTITY = 99;

/** Ilość w koszyku: liczba całkowita 1..99 (CHECK po stronie bazy to pilnuje niezależnie). */
export function isValidQuantity(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= MIN_QUANTITY &&
    value <= MAX_QUANTITY
  );
}

/** ID pozycji koszyka: dodatnia liczba całkowita (CartItem.id to Int w Prisma). */
export function parseCartItemId(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 1) return null;
  return value;
}

const MAX_PRODUCT_ID = 2147483647;

/** productId przyjmowany z klienta (np. z przycisku "Dodaj do koszyka"). */
export function parseCartProductId(value: unknown): number | null {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isSafeInteger(n) || n < 1 || n > MAX_PRODUCT_ID) return null;
  return n;
}
