import { notFound } from "next/navigation";
import { connection } from "next/server";
import Link from "next/link";
import Image from "next/image";
import { productRepository } from "@/lib/products/repository";
import { formatPriceFromGrosze, CATEGORY_LABELS } from "@/lib/products/format";
import { parseProductId } from "@/lib/products/id";
import type { ProductType } from "@/lib/products/types";

const VALID_CATEGORIES: ProductType[] = ["cpu", "gpu", "ram", "disk"];

type CatalogParams = { slug?: string[] };

/**
 * Opcjonalna trasa catch-all: [[...slug]]
 * - 0 segmentów  -> /catalog               : lista kategorii
 * - 1 segment    -> /catalog/cpu           : produkty danej kategorii
 * - 2 segmenty   -> /catalog/cpu/17        : jeden produkt danej kategorii
 * - >2 segmenty  -> notFound()
 *
 * Gdyby to był zwykły catch-all [...slug] (bez podwójnych nawiasów),
 * sam /catalog (0 segmentów) w ogóle by nie dopasował tej trasy —
 * różnica między [...slug] a [[...slug]] to właśnie opcjonalność
 * przypadku z zerową liczbą segmentów.
 */
export default async function CatalogPage({ params }: { params: Promise<CatalogParams> }) {
  await connection();
  const { slug = [] } = await params;

  if (slug.length === 0) {
    return (
      <>
        <h1 className="mb-4 text-2xl font-semibold">Katalog wg kategorii</h1>
        <ul className="list-none space-y-2 p-0">
          {VALID_CATEGORIES.map((category) => (
            <li key={category}>
              <Link href={`/catalog/${category}`} className="text-blue-700 underline">
                {CATEGORY_LABELS[category]}
              </Link>
            </li>
          ))}
        </ul>
      </>
    );
  }

  if (slug.length === 1) {
    const [categoryRaw] = slug;
    if (!VALID_CATEGORIES.includes(categoryRaw as ProductType)) notFound();
    const category = categoryRaw as ProductType;
    const products = await productRepository.getProducts({ type: category });

    return (
      <>
        <h1 className="mb-4 text-2xl font-semibold">{CATEGORY_LABELS[category]}</h1>
        <ul className="grid list-none grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4 p-0">
          {products.map((product) => (
            <li key={product.id} className="rounded border border-gray-200 p-3">
              <Link href={`/catalog/${category}/${product.id}`} className="block">
                <span className="relative mb-2 block aspect-[4/3] overflow-hidden rounded bg-gray-100">
                  <Image src={product.image} alt={product.name} fill sizes="220px" />
                </span>
                <span className="block font-medium">{product.name}</span>
                <span className="block text-sm text-gray-500">
                  {formatPriceFromGrosze(product.price)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </>
    );
  }

  if (slug.length === 2) {
    const [categoryRaw, idRaw] = slug;
    if (!VALID_CATEGORIES.includes(categoryRaw as ProductType)) notFound();
    const category = categoryRaw as ProductType;

    const id = parseProductId(idRaw);
    if (id === null) notFound();

    const product = await productRepository.getProductById(id);
    if (!product || product.type !== category) notFound();

    return (
      <article className="max-w-2xl">
        <Link href={`/catalog/${category}`} className="mb-4 inline-block text-sm text-blue-700 underline">
          ← Powrót do kategorii
        </Link>
        <h1 className="mb-4 text-2xl font-semibold">{product.name}</h1>
        <p className="mb-2 font-semibold">{formatPriceFromGrosze(product.price)}</p>
        <p className="text-gray-700">{product.description}</p>
      </article>
    );
  }

  notFound();
}
