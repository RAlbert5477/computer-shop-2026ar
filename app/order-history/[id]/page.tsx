import { notFound } from "next/navigation";
import { connection } from "next/server";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCurrentSession } from "@/lib/auth/session";
import { getOrderForUser } from "@/lib/orders/repository";
import { formatPriceFromGrosze } from "@/lib/products/format";
import { parsePositiveId } from "@/lib/parsePositiveId";

type OrderDetailParams = { id: string };

export const metadata = { title: "Zamówienie" };

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<OrderDetailParams>;
}) {
  await connection();
  const session = await getCurrentSession();

  if (!session) {
    return (
      <>
        <h1 className="mb-4 text-2xl font-semibold">Zamówienie</h1>
        <p className="text-gray-700">Zaloguj się (GitHub), aby zobaczyć to zamówienie.</p>
      </>
    );
  }

  const { id } = await params;
  const orderId = parsePositiveId(id);
  if (orderId === null) notFound();

  const order = await getOrderForUser(prisma, session.user.id, orderId);
  // Zamówienie innego użytkownika daje DOKŁADNIE ten sam wynik (404) co
  // zamówienie, które w ogóle nie istnieje — patrz lib/orders/repository.ts.
  if (!order) notFound();

  const total = order.items.reduce((sum, item) => sum + item.lineTotal, 0);

  return (
    <article className="max-w-2xl">
      <Link href="/order-history" className="mb-4 inline-block text-sm text-blue-700 underline">
        ← Powrót do historii zamówień
      </Link>
      <h1 className="mb-2 text-2xl font-semibold">Zamówienie {order.number}</h1>
      <p className="mb-4 text-sm text-gray-500">Status: {order.status}</p>
      <ul className="list-none space-y-2 p-0">
        {order.items.map((item) => (
          <li key={item.id} className="flex justify-between gap-4 border-b border-gray-100 pb-2">
            <span>
              {item.productCode} — {item.productName}
            </span>
            <span className="whitespace-nowrap">
              {item.quantity} × {formatPriceFromGrosze(item.unitPrice)} = {formatPriceFromGrosze(item.lineTotal)}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-right text-lg font-semibold">Suma: {formatPriceFromGrosze(total)}</p>
    </article>
  );
}
