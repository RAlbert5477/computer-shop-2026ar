const MAX_ID = 2147483647;

/**
 * Wspólny parser identyfikatorów całkowitych dodatnich (segmenty tras typu
 * [id]) — używany przez produkty (Lab 06/07), zamówienia i pozycje koszyka
 * (Lab 08/09). Odrzuca zły format BEZ rzucania wyjątku (null), żeby wywołujący
 * mógł odróżnić "zły format" od "nie znaleziono" i od awarii repozytorium.
 */
export function parsePositiveId(raw: string): number | null {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > 10) return null;
  if (!/^[1-9][0-9]*$/.test(raw)) return null;
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value < 1 || value > MAX_ID) return null;
  return value;
}
