import type { ProductType } from "./types";

const PRICE_FORMATTER = new Intl.NumberFormat("pl-PL", {
  style: "currency",
  currency: "PLN",
});

export function formatPriceFromGrosze(grosze: number): string {
  return PRICE_FORMATTER.format(grosze / 100);
}

export const CATEGORY_LABELS: Record<ProductType, string> = {
  cpu: "Procesor",
  gpu: "Karta graficzna",
  ram: "Pamięć RAM",
  disk: "Dysk",
};
