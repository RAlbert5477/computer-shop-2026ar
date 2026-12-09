import { NextResponse } from "next/server";
import { productRepository } from "@/lib/products/repository";
import type { ProductSort, ProductStock, ProductType } from "@/lib/products/types";

const VALID_TYPES: ProductType[] = ["cpu", "gpu", "ram", "disk"];
const VALID_STOCKS: ProductStock[] = ["available", "unavailable"];
const VALID_SORTS: ProductSort[] = ["name", "newest"];

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const typeParam = searchParams.get("type");
  const stockParam = searchParams.get("stock");
  const sortParam = searchParams.get("sort");

  if (typeParam !== null && !VALID_TYPES.includes(typeParam as ProductType)) {
    return NextResponse.json(
      { error: `Nieprawidłowa wartość parametru "type": ${typeParam}` },
      { status: 400 },
    );
  }
  if (stockParam !== null && !VALID_STOCKS.includes(stockParam as ProductStock)) {
    return NextResponse.json(
      { error: `Nieprawidłowa wartość parametru "stock": ${stockParam}` },
      { status: 400 },
    );
  }
  if (sortParam !== null && !VALID_SORTS.includes(sortParam as ProductSort)) {
    return NextResponse.json(
      { error: `Nieprawidłowa wartość parametru "sort": ${sortParam}` },
      { status: 400 },
    );
  }

  try {
    const products = await productRepository.getProducts({
      type: (typeParam as ProductType | null) ?? undefined,
      stock: (stockParam as ProductStock | null) ?? undefined,
      sort: (sortParam as ProductSort | null) ?? undefined,
    });
    return NextResponse.json(products);
  } catch {
    return NextResponse.json({ error: "Błąd wewnętrzny serwera." }, { status: 500 });
  }
}
