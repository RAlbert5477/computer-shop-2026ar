"use client";

import { useState } from "react";

/**
 * Licznik kliknięć w stanie komponentu klienckiego.
 * Stan przetrwa nawigację przez <Link> (ten sam drzewo komponentów w layoucie),
 * ale zresetuje się przy pełnym przeładowaniu strony (F5) — to świadomie
 * demonstruje różnicę między nawigacją miękką a twardym reloadem.
 */
export default function VisitCounter() {
  const [count, setCount] = useState(0);

  return (
    <button
      type="button"
      onClick={() => setCount((c) => c + 1)}
      className="rounded border border-gray-300 px-3 py-1 text-sm"
      aria-label="Licznik kliknięć w ramach bieżącej sesji przeglądarki"
    >
      Licznik: {count}
    </button>
  );
}
