"use client";

import { useEffect } from "react";

export default function ProductDetailError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    // eslint-disable-next-line no-console
    console.error("Błąd strony szczegółów produktu:", error.digest ?? error.message);
  }, [error]);

  return (
    <div role="alert" className="rounded border border-red-300 bg-red-50 p-4">
      <p className="mb-3 text-red-900">
        Wystąpił błąd podczas ładowania szczegółów produktu. Spróbuj ponownie.
      </p>
      <button
        type="button"
        onClick={retry}
        className="rounded border border-red-400 bg-white px-3 py-1 text-sm text-red-900"
      >
        Spróbuj ponownie
      </button>
    </div>
  );
}
