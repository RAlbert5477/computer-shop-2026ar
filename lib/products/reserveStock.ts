import type { PrismaClient } from "@/lib/generated/prisma/client";

export interface ReservationResult {
  success: boolean;
  remainingAmount?: number;
}

/**
 * Rozszerzenie "Zapis współbieżny": atomowa rezerwacja stanu magazynowego.
 *
 * Warunek wystarczającej ilości ("amount" >= quantity) jest częścią SAMEGO
 * zapytania UPDATE (WHERE), a nie osobnego odczytu wykonanego wcześniej.
 * Dzięki temu Postgres sprawdza warunek i zapisuje nową wartość w jednej,
 * atomowej operacji na poziomie wiersza — przy dwóch równoczesnych próbach
 * rezerwacji tej samej (ostatniej) sztuki jedna z nich czeka na blokadę
 * wiersza, a gdy ją dostanie, ponownie widzi JUŻ zaktualizowany stan i jej
 * WHERE przestaje być spełnione, więc `updateMany` zaktualizuje 0 wierszy.
 * Nie potrzeba tu wyższego poziomu izolacji ani ręcznego ponawiania —
 * domyślny READ COMMITTED Postgresa wystarcza, bo odczyt i zapis są jedną
 * instrukcją.
 *
 * Gdyby zamiast tego najpierw odczytać `amount`, sprawdzić warunek w kodzie
 * JS, a potem wykonać bezwarunkowy `UPDATE ... SET amount = amount - 1`, obie
 * współbieżne próby mogłyby odczytać ten sam stan PRZED zapisem którejkolwiek
 * z nich i obie uznać rezerwację za możliwą — to właśnie ma wykryć
 * scripts/concurrent-reservation-demo.ts.
 */
export async function reserveStock(
  prisma: PrismaClient,
  productId: number,
  quantity: number,
): Promise<ReservationResult> {
  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    throw new Error(`Nieprawidłowa ilość do rezerwacji: ${quantity}`);
  }

  const result = await prisma.product.updateMany({
    where: { id: productId, amount: { gte: quantity } },
    data: { amount: { decrement: quantity } },
  });

  if (result.count !== 1) {
    return { success: false };
  }

  const updated = await prisma.product.findUnique({ where: { id: productId } });
  return { success: true, remainingAmount: updated?.amount };
}
