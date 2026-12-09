import type { Product } from "./types";

/**
 * Wspólna funkcja wyliczająca klucz sortowania po nazwie — używana zarówno
 * przy porównaniach w pamięci (Lab 06/07), jak i przy zapisie kolumny
 * Product.nameSortKey w seedzie (Lab 08). Normalizacja NFC + lowercase,
 * niezależna od wielkości liter.
 */
export function computeNameSortKey(name: string): string {
  return name.normalize("NFC").toLowerCase().normalize("NFC");
}

/** Klucz sortowania jako bajty UTF-8 — do porównań Buffer.compare w pamięci. */
export function nameSortKey(name: string): Buffer {
  return Buffer.from(computeNameSortKey(name), "utf8");
}

export function compareByName(a: Product, b: Product): number {
  const cmp = Buffer.compare(nameSortKey(a.name), nameSortKey(b.name));
  if (cmp !== 0) return cmp;
  return a.id - b.id;
}

export function compareByNewest(a: Product, b: Product): number {
  const diff = new Date(b.date).getTime() - new Date(a.date).getTime();
  if (diff !== 0) return diff;
  return a.id - b.id;
}
