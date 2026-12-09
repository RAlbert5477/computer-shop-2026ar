import { productRepository } from "./repository";
import { parseProductId } from "./id";
import type { Product } from "./types";

/**
 * Ładuje produkt na podstawie surowego segmentu ścieżki.
 * - zwraca null, gdy format id jest niepoprawny lub produkt nie istnieje,
 * - NIE przechwytuje błędów repozytorium — te muszą propagować się dalej
 *   do najbliższego error.tsx (nie są "brakiem produktu").
 */
export async function loadProduct(rawId: string): Promise<Product | null> {
  const id = parseProductId(rawId);
  if (id === null) return null;
  return productRepository.getProductById(id);
}
