"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { removeItem, setQuantity } from "@/lib/cart/actions";
import { formatPriceFromGrosze } from "@/lib/products/format";
import type { CartViewItem } from "@/lib/cart/service";

export default function CartView({ items, totalGrosze }: { items: CartViewItem[]; totalGrosze: number }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [pendingItemId, setPendingItemId] = useState<number | null>(null);
  const router = useRouter();

  function handleQuantityChange(itemId: number, quantity: number) {
    setError(null);
    setPendingItemId(itemId);
    startTransition(async () => {
      const result = await setQuantity(itemId, quantity);
      if (!result.ok) setError(result.error);
      router.refresh();
    });
  }

  function handleRemove(itemId: number) {
    setError(null);
    setPendingItemId(itemId);
    startTransition(async () => {
      const result = await removeItem(itemId);
      if (!result.ok) setError(result.error);
      router.refresh();
    });
  }

  if (items.length === 0) {
    return <p className="text-gray-700">Twój koszyk jest obecnie pusty.</p>;
  }

  return (
    <div>
      {error && (
        <p role="alert" className="mb-4 rounded border border-red-300 bg-red-50 p-3 text-red-900">
          {error}
        </p>
      )}
      <ul className="list-none space-y-3 p-0">
        {items.map((item) => {
          const itemPending = isPending && pendingItemId === item.id;
          const maxAllowed = Math.min(99, item.stock);
          return (
            <li
              key={item.id}
              className="flex flex-wrap items-center gap-4 rounded border border-gray-200 p-3"
            >
              <span className="min-w-0 flex-1 font-medium">{item.name}</span>
              <span className="w-28 text-sm text-gray-600">{formatPriceFromGrosze(item.unitPrice)} / szt.</span>
              <label className="flex items-center gap-1 text-sm">
                Ilość:
                <input
                  type="number"
                  min={1}
                  max={maxAllowed > 0 ? maxAllowed : 1}
                  defaultValue={item.quantity}
                  disabled={itemPending}
                  aria-label={`Ilość — ${item.name}`}
                  onBlur={(event) => {
                    const value = Number(event.target.value);
                    if (Number.isFinite(value) && value !== item.quantity) {
                      handleQuantityChange(item.id, value);
                    }
                  }}
                  className="w-16 rounded border border-gray-300 px-2 py-1"
                />
              </label>
              <span className="w-28 text-right font-semibold">{formatPriceFromGrosze(item.lineTotal)}</span>
              <button
                type="button"
                disabled={itemPending}
                onClick={() => handleRemove(item.id)}
                className="rounded border border-gray-300 px-2 py-1 text-sm disabled:opacity-50"
              >
                Usuń
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-right text-lg font-semibold">Suma: {formatPriceFromGrosze(totalGrosze)}</p>
    </div>
  );
}
