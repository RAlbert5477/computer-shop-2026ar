import "server-only";
import { prisma } from "@/lib/db";
import type { Product, ProductCriteria, ProductRepository, ProductType } from "./types";
import type {
  Product as PrismaProductRow,
  Category as PrismaCategoryRow,
  Prisma,
} from "@/lib/generated/prisma/client";

type ProductWithCategory = PrismaProductRow & { category: PrismaCategoryRow };

function toDomainProduct(row: ProductWithCategory): Product {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    type: row.category.code as ProductType,
    price: row.price,
    amount: row.amount,
    description: row.description,
    date: row.date.toISOString(),
    image: row.image,
  };
}

/**
 * Implementacja repozytorium oparta na Prisma/PostgreSQL (Lab 08).
 * Kryteria where/orderBy budowane są z wcześniej zwalidowanych parametrów
 * URL (patrz lib/products/searchParams.ts) — nie odczytujemy całej tabeli,
 * aby filtrować ją w pamięci. Błędy zapytania (np. niedostępna baza) NIE są
 * przechwytywane — propagują się jako odrzucona obietnica, zgodnie
 * z kontraktem z Lab 06/07 (loadProduct.ts na tym polega).
 */
export class PrismaProductRepository implements ProductRepository {
  async getProducts(criteria: ProductCriteria = {}): Promise<Product[]> {
    const where: Prisma.ProductWhereInput = {};

    if (criteria.type !== undefined) {
      where.category = { code: criteria.type };
    }
    if (criteria.stock === "available") {
      where.amount = { gt: 0 };
    } else if (criteria.stock === "unavailable") {
      where.amount = 0;
    }

    const sort = criteria.sort ?? "name";
    const orderBy: Prisma.ProductOrderByWithRelationInput[] =
      sort === "newest"
        ? [{ date: "desc" }, { id: "asc" }]
        : [{ nameSortKey: "asc" }, { id: "asc" }];

    const rows = await prisma.product.findMany({
      where,
      orderBy,
      include: { category: true },
    });

    return rows.map(toDomainProduct);
  }

  async getProductById(id: number): Promise<Product | null> {
    const row = await prisma.product.findUnique({
      where: { id },
      include: { category: true },
    });
    return row ? toDomainProduct(row) : null;
  }
}

export const productRepository: ProductRepository = new PrismaProductRepository();
