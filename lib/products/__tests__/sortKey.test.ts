import { describe, expect, it } from "vitest";
import { compareByName, compareByNewest } from "../sortKey";
import type { Product } from "../types";

function makeProduct(overrides: Partial<Product>): Product {
  return {
    id: 1,
    code: "CODE000001",
    name: "Nazwa",
    type: "cpu",
    price: 1000,
    amount: 1,
    description: "opis",
    date: "2026-01-01T00:00:00.000Z",
    image: "/images/products/cpu.svg",
    ...overrides,
  };
}

describe("compareByName", () => {
  it("sortuje bez względu na wielkość liter i normalizację Unicode", () => {
    const products: Product[] = [
      makeProduct({ id: 1, name: "Żubr" }),
      makeProduct({ id: 2, name: "żagiel" }),
      makeProduct({ id: 3, name: "orzeł" }),
      makeProduct({ id: 4, name: "Orzeł" }),
      makeProduct({ id: 5, name: "łowca" }),
      makeProduct({ id: 6, name: "ŻUBR" }),
    ];

    const sorted = [...products].sort(compareByName);
    const ids = sorted.map((p) => p.id);

    // Kolejność bajtowa UTF-8 po lowercase (= kolejność wg punktów kodowych):
    // "o" (U+006F) < "ł" (U+0142) < "ż" (U+017C), więc "orzeł" < "łowca" < "żagiel"/"żubr".
    // Zweryfikowano bezpośrednim uruchomieniem Buffer.compare (patrz też compareByName).
    expect(ids).toEqual([3, 4, 5, 2, 1, 6]);
  });

  it("przy identycznych nazwach rozstrzyga remis rosnąco po id", () => {
    const products: Product[] = [
      makeProduct({ id: 5, name: "Dysk SSD Łowca" }),
      makeProduct({ id: 1, name: "Dysk SSD Łowca" }),
      makeProduct({ id: 3, name: "Dysk SSD Łowca" }),
    ];
    const sorted = [...products].sort(compareByName);
    expect(sorted.map((p) => p.id)).toEqual([1, 3, 5]);
  });
});

describe("compareByNewest", () => {
  it("sortuje malejąco po dacie", () => {
    const products: Product[] = [
      makeProduct({ id: 1, date: "2025-01-01T00:00:00.000Z" }),
      makeProduct({ id: 2, date: "2026-06-01T00:00:00.000Z" }),
      makeProduct({ id: 3, date: "2024-01-01T00:00:00.000Z" }),
    ];
    const sorted = [...products].sort(compareByNewest);
    expect(sorted.map((p) => p.id)).toEqual([2, 1, 3]);
  });

  it("przy identycznych datach rozstrzyga remis rosnąco po id", () => {
    const products: Product[] = [
      makeProduct({ id: 7, date: "2026-01-01T00:00:00.000Z" }),
      makeProduct({ id: 2, date: "2026-01-01T00:00:00.000Z" }),
    ];
    const sorted = [...products].sort(compareByNewest);
    expect(sorted.map((p) => p.id)).toEqual([2, 7]);
  });
});
