import { parsePositiveId } from "@/lib/parsePositiveId";

/**
 * Parsuje surowy fragment ścieżki (segment dynamicznej trasy [id]) na
 * poprawny identyfikator produktu. Zwraca null dla każdej wartości o
 * niepoprawnym formacie (nie rzuca wyjątku) — odróżnia to "zły format"
 * od "produkt nie istnieje" oraz od awarii repozytorium.
 */
export function parseProductId(raw: string): number | null {
  return parsePositiveId(raw);
}
