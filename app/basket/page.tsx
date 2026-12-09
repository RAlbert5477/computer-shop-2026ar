import { connection } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentSession } from "@/lib/auth/session";
import { getCartForUser } from "@/lib/cart/service";
import CartView from "@/components/cart/CartView";

export const metadata = { title: "Koszyk" };

export default async function BasketPage() {
  // Zawartość koszyka zależy od sesji żądania — nie powinna być buforowana
  // statycznie (analogicznie do connection() w katalogu, Lab 08).
  await connection();

  const session = await getCurrentSession();

  if (!session) {
    return (
      <>
        <h1 className="mb-4 text-2xl font-semibold">Koszyk</h1>
        <p className="text-gray-700">Zaloguj się (GitHub), aby zobaczyć swój koszyk.</p>
      </>
    );
  }

  const { items, totalGrosze } = await getCartForUser(prisma, session.user.id);

  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Koszyk</h1>
      <CartView items={items} totalGrosze={totalGrosze} />
    </>
  );
}
