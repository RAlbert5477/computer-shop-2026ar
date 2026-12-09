import { connection } from "next/server";
import Image from "next/image";
import Link from "next/link";
import { productRepository } from "@/lib/products/repository";
import { formatPriceFromGrosze, CATEGORY_LABELS } from "@/lib/products/format";
import { interpretProductSearchParams } from "@/lib/products/searchParams";
import { delay } from "@/lib/delay";

export const metadata = { title: "Katalog produktów" };

type RawSearchParams = Record<string, string | string[] | undefined>;

export default async function ProductListPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  // Lab 08: wymusza odczyt aktualnych danych z bazy przy każdym żądaniu
  // (bez tego strona mogłaby zostać zbuforowana/sprerenderowana statycznie).
  await connection();

  const delayMs = Number(process.env.PRODUCT_LIST_DELAY_MS ?? 800);
  if (delayMs > 0) await delay(delayMs);

  const raw = await searchParams;
  const { criteria, ui, warnings } = interpretProductSearchParams(raw);
  const products = await productRepository.getProducts(criteria);
  const hasActiveFilters = ui.type !== "all" || ui.stock !== "all" || ui.sort !== "name";

  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Katalog produktów</h1>

      {warnings.length > 0 && (
        <ul
          role="alert"
          className="mb-4 space-y-1 rounded border border-amber-400 bg-amber-50 p-3 text-sm text-amber-900"
        >
          {warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      )}

      <form
        method="get"
        aria-label="Filtry katalogu"
        className="mb-6 flex flex-wrap items-end gap-4 rounded border border-gray-200 p-4"
      >
        <div className="flex flex-col gap-1">
          <label htmlFor="type" className="text-sm font-medium text-gray-700">
            Kategoria
          </label>
          <select
            id="type"
            name="type"
            defaultValue={ui.type}
            className="rounded border border-gray-300 px-2 py-1 text-sm"
          >
            <option value="all">Wszystkie</option>
            <option value="cpu">{CATEGORY_LABELS.cpu}</option>
            <option value="gpu">{CATEGORY_LABELS.gpu}</option>
            <option value="ram">{CATEGORY_LABELS.ram}</option>
            <option value="disk">{CATEGORY_LABELS.disk}</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="stock" className="text-sm font-medium text-gray-700">
            Dostępność
          </label>
          <select
            id="stock"
            name="stock"
            defaultValue={ui.stock}
            className="rounded border border-gray-300 px-2 py-1 text-sm"
          >
            <option value="all">Wszystkie</option>
            <option value="available">Dostępne</option>
            <option value="unavailable">Niedostępne</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="sort" className="text-sm font-medium text-gray-700">
            Sortowanie
          </label>
          <select
            id="sort"
            name="sort"
            defaultValue={ui.sort}
            className="rounded border border-gray-300 px-2 py-1 text-sm"
          >
            <option value="name">Nazwa (A–Z)</option>
            <option value="newest">Najnowsze</option>
          </select>
        </div>

        <button
          type="submit"
          className="rounded bg-blue-700 px-4 py-1.5 text-sm font-medium text-white"
        >
          Zastosuj
        </button>

        {hasActiveFilters && (
          <Link href="/product-list" className="text-sm text-blue-700 underline">
            Wyczyść filtry
          </Link>
        )}
      </form>

      {products.length === 0 ? (
        <p className="text-gray-600">Brak produktów spełniających wybrane kryteria.</p>
      ) : (
        <ul className="grid list-none grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4 p-0">
          {products.map((product) => (
            <li key={product.id} className="rounded border border-gray-200 p-3">
              <Link href={`/product-list/${product.id}`} className="block">
                <span className="relative mb-2 block aspect-[4/3] overflow-hidden rounded bg-gray-100">
                  <Image
                    src={product.image}
                    alt={product.name}
                    fill
                    sizes="(max-width: 640px) 100vw, 220px"
                  />
                </span>
                <span className="block font-medium text-gray-900">{product.name}</span>
                <span className="block text-sm text-gray-500">
                  {CATEGORY_LABELS[product.type]}
                </span>
                <span className="mt-1 block font-semibold text-gray-900">
                  {formatPriceFromGrosze(product.price)}
                </span>
                <span
                  className={
                    product.amount > 0
                      ? "text-sm text-green-700"
                      : "text-sm text-red-700"
                  }
                >
                  {product.amount > 0 ? `Dostępne (${product.amount} szt.)` : "Niedostępne"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
