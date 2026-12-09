import type { ProductCriteria, ProductSort, ProductStock, ProductType } from "./types";

type RawSearchParams = Record<string, string | string[] | undefined>;

const VALID_TYPES: ProductType[] = ["cpu", "gpu", "ram", "disk"];
const VALID_STOCKS: ProductStock[] = ["available", "unavailable"];
const VALID_SORTS: ProductSort[] = ["name", "newest"];

export interface ProductSearchParamsUi {
  type: ProductType | "all";
  stock: ProductStock | "all";
  sort: ProductSort;
}

export interface InterpretedProductSearchParams {
  criteria: ProductCriteria;
  ui: ProductSearchParamsUi;
  warnings: string[];
}

function interpretParam<T extends string>(
  raw: string | string[] | undefined,
  allowed: readonly T[],
  label: string,
  warnings: string[],
): T | undefined {
  if (raw === undefined) return undefined; // brak parametru -> wartość domyślna, bez ostrzeżenia
  if (Array.isArray(raw)) {
    warnings.push(`Parametr „${label}” podano wielokrotnie — zastosowano wartość domyślną.`);
    return undefined;
  }
  if (raw.length === 0) {
    warnings.push(`Parametr „${label}” jest pusty — zastosowano wartość domyślną.`);
    return undefined;
  }
  if (!allowed.includes(raw as T)) {
    warnings.push(`Nierozpoznana wartość parametru „${label}”: „${raw}” — zastosowano wartość domyślną.`);
    return undefined;
  }
  return raw as T;
}

export function interpretProductSearchParams(raw: RawSearchParams): InterpretedProductSearchParams {
  const warnings: string[] = [];

  const type = interpretParam(raw.type, VALID_TYPES, "type", warnings);
  const stock = interpretParam(raw.stock, VALID_STOCKS, "stock", warnings);
  const sort = interpretParam(raw.sort, VALID_SORTS, "sort", warnings) ?? "name";

  const criteria: ProductCriteria = { sort };
  if (type !== undefined) criteria.type = type;
  if (stock !== undefined) criteria.stock = stock;

  return {
    criteria,
    ui: {
      type: type ?? "all",
      stock: stock ?? "all",
      sort,
    },
    warnings,
  };
}
