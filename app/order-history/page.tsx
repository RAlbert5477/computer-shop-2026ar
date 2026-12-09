import { connection } from "next/server";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCurrentSession } from "@/lib/auth/session";
import { getOrdersForUser } from "@/lib/orders/repository";
import { formatPriceFromGrosze } from "@/lib/products/format";

export const metadata = { title: "Historia zamówień" };

const STATUS_LABELS: Record<string, string> = {
  pending: "oczekujące",
  paid: "opłacone",
  shipped: "wysłane",
  completed: "zrealizowane",
  cancelled: "anulowane",
};

export default async function OrderHistoryPage() {
  await connection();
  const session = await getCurrentSession();

  if (!session) {
    return (
      <>
        <h1 className="mb-4 text-2xl font-semibold">Historia zamówień</h1>
        <p className="text-gray-700">Zaloguj się (GitHub), aby zobaczyć swoje zamówienia.</p>
      </>
    );
  }

  const orders = await getOrdersForUser(prisma, session.user.id);

  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Historia zamówień</h1>
      {orders.length === 0 ? (
        <p className="text-gray-700">Nie masz jeszcze żadnych złożonych zamówień.</p>
      ) : (
        <ul className="list-none space-y-3 p-0">
          {orders.map((order) => {
            const total = order.items.reduce((sum, item) => sum + item.lineTotal, 0);
            return (
              <li key={order.id} className="rounded border border-gray-200 p-3">
                <Link href={`/order-history/${order.id}`} className="font-medium text-blue-700 underline">
                  {order.number}
                </Link>
                <span className="ml-2 text-sm text-gray-500">
                  ({STATUS_LABELS[order.status] ?? order.status})
                </span>
                <span className="float-right font-semibold">{formatPriceFromGrosze(total)}</span>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
