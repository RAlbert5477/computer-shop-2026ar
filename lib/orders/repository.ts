import type { PrismaClient } from "@/lib/generated/prisma/client";

/**
 * Rozszerzenie "Historia użytkownika": obie funkcje przyjmują `prisma` oraz
 * `userId` JAWNIE jako argumenty (ten sam wzorzec co
 * lib/products/reserveStock.ts i lib/cart/service.ts) i filtrują NIM samo
 * zapytanie — nigdy odczyt-wszystko-a-potem-sprawdź. getOrderForUser zwraca
 * null RÓWNIEŻ gdy zamówienie istnieje, ale należy do kogoś innego — ten sam
 * wynik jak dla "nie istnieje", więc strona nie ujawnia, które z tych dwóch
 * to było.
 */

export async function getOrdersForUser(prisma: PrismaClient, userId: string) {
  return prisma.order.findMany({
    where: { userId },
    include: { items: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function getOrderForUser(prisma: PrismaClient, userId: string, orderId: number) {
  return prisma.order.findFirst({
    where: { id: orderId, userId },
    include: { items: true },
  });
}
