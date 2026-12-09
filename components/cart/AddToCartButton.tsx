"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addProduct } from "@/lib/cart/actions";

export default function AddToCartButton({ productId }: { productId: number }) {
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const router = useRouter();

  function handleClick() {
    setMessage(null);
    startTransition(async () => {
      const result = await addProduct(productId);
      setMessage(result.ok ? "Dodano do koszyka." : result.error);
      router.refresh();
    });
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleClick}
        disabled={isPending}
        className="rounded bg-blue-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {isPending ? "Dodawanie…" : "Dodaj do koszyka"}
      </button>
      {message && (
        <p role="status" className="mt-1 text-sm text-gray-600">
          {message}
        </p>
      )}
    </div>
  );
}
