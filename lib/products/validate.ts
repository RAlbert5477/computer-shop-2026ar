import type { Product, ProductType } from "./types";

export class ProductValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProductValidationError";
  }
}

const VALID_TYPES: ProductType[] = ["cpu", "gpu", "ram", "disk"];
const MAX_ID = 2147483647;
// Zakres ceny w groszach: 1 grosz .. 100 000 000,00 zł
const MAX_PRICE = 10000000000;
const MAX_AMOUNT = 1000000;

export function isSafeIntInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max;
}

// Wykrywa znaki NUL oraz samotne (niesparowane) surogaty UTF-16.
const INVALID_UNICODE_RE = /[\u0000\u{D800}-\u{DFFF}]/u;

export function hasInvalidUnicode(value: string): boolean {
  return INVALID_UNICODE_RE.test(value);
}

export function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  // Odrzuca napisy, które "wyglądają" jak data, ale nie są kanonicznym ISO
  // (np. zaokrąglenia, inny format) — wymagamy dokładnego round-tripu.
  return date.toISOString() === value || date.toISOString().slice(0, 10) === value.slice(0, 10);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && !hasInvalidUnicode(value);
}

export function validateProductShape(raw: unknown): Product {
  if (typeof raw !== "object" || raw === null) {
    throw new ProductValidationError("Produkt musi być obiektem.");
  }
  const candidate = raw as Record<string, unknown>;

  if (!isSafeIntInRange(candidate.id, 1, MAX_ID)) {
    throw new ProductValidationError(`Nieprawidłowe id produktu: ${String(candidate.id)}`);
  }
  if (!isNonEmptyString(candidate.code)) {
    throw new ProductValidationError(`Nieprawidłowy kod produktu (id=${candidate.id}).`);
  }
  if (!isNonEmptyString(candidate.name)) {
    throw new ProductValidationError(`Nieprawidłowa nazwa produktu (id=${candidate.id}).`);
  }
  if (typeof candidate.type !== "string" || !VALID_TYPES.includes(candidate.type as ProductType)) {
    throw new ProductValidationError(`Nieprawidłowy typ produktu (id=${candidate.id}): ${String(candidate.type)}`);
  }
  if (!isSafeIntInRange(candidate.price, 0, MAX_PRICE)) {
    throw new ProductValidationError(`Nieprawidłowa cena produktu (id=${candidate.id}).`);
  }
  if (!isSafeIntInRange(candidate.amount, 0, MAX_AMOUNT)) {
    throw new ProductValidationError(`Nieprawidłowy stan magazynowy (id=${candidate.id}).`);
  }
  if (!isNonEmptyString(candidate.description)) {
    throw new ProductValidationError(`Nieprawidłowy opis produktu (id=${candidate.id}).`);
  }
  if (!isValidIsoDate(candidate.date)) {
    throw new ProductValidationError(`Nieprawidłowa data produktu (id=${candidate.id}).`);
  }
  if (!isNonEmptyString(candidate.image)) {
    throw new ProductValidationError(`Nieprawidłowa ścieżka obrazka (id=${candidate.id}).`);
  }

  return {
    id: candidate.id as number,
    code: candidate.code as string,
    name: candidate.name as string,
    type: candidate.type as ProductType,
    price: candidate.price as number,
    amount: candidate.amount as number,
    description: candidate.description as string,
    date: candidate.date as string,
    image: candidate.image as string,
  };
}

export function validateProducts(raw: unknown): Product[] {
  if (!Array.isArray(raw)) {
    throw new ProductValidationError("Dane produktów muszą być tablicą.");
  }

  const products = raw.map(validateProductShape);

  const ids = new Set<number>();
  const codes = new Set<string>();
  for (const product of products) {
    if (ids.has(product.id)) {
      throw new ProductValidationError(`Zduplikowane id produktu: ${product.id}`);
    }
    ids.add(product.id);
    if (codes.has(product.code)) {
      throw new ProductValidationError(`Zduplikowany kod produktu: ${product.code}`);
    }
    codes.add(product.code);
  }

  return products;
}
