import { notFound } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { loadProduct } from "@/lib/products/loadProduct";
import { formatPriceFromGrosze, CATEGORY_LABELS } from "@/lib/products/format";
import AddToCartButton from "@/components/cart/AddToCartButton";

type ProductPageParams = { id: string };

// Lab 08: usunięto generateStaticParams z rozszerzenia Lab 07 — prerenderowanie
// statyczne kilku ID blokowałoby odczyt aktualnego stanu z bazy (patrz rozdz. 7
// laboratorium: "Usuń ograniczenia dynamicParams/prerenderowania...").

export async function generateMetadata({
  params,
}: {
  params: Promise<ProductPageParams>;
}): Promise<Metadata> {
  await connection();
  const { id } = await params;
  const product = await loadProduct(id);
  return { title: product ? product.name : "Nie znaleziono produktu" };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<ProductPageParams>;
}) {
  await connection();
  const { id } = await params;
  const product = await loadProduct(id);
  if (!product) notFound();

  return (
    <article className="max-w-2xl">
      <Link href="/product-list" className="mb-4 inline-block text-sm text-blue-700 underline">
        ← Powrót do katalogu
      </Link>
      <h1 className="mb-4 text-2xl font-semibold">{product.name}</h1>

      <Link
        id="product-image-trigger"
        href={`/product-list/${product.id}/image`}
        className="relative mb-4 block aspect-[4/3] w-full max-w-md overflow-hidden rounded bg-gray-100"
      >
        <Image
          src={product.image}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 100vw, 448px"
        />
      </Link>

      <dl className="mb-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="font-medium text-gray-600">Kod</dt>
        <dd>{product.code}</dd>
        <dt className="font-medium text-gray-600">Kategoria</dt>
        <dd>{CATEGORY_LABELS[product.type]}</dd>
        <dt className="font-medium text-gray-600">Cena</dt>
        <dd>{formatPriceFromGrosze(product.price)}</dd>
        <dt className="font-medium text-gray-600">Dostępność</dt>
        <dd className={product.amount > 0 ? "text-green-700" : "text-red-700"}>
          {product.amount > 0 ? `Dostępne (${product.amount} szt.)` : "Niedostępne"}
        </dd>
        <dt className="font-medium text-gray-600">Data dodania</dt>
        <dd>{new Date(product.date).toLocaleDateString("pl-PL")}</dd>
      </dl>

      <p className="mb-4 text-gray-700">{product.description}</p>

      <AddToCartButton productId={product.id} />
    </article>
  );
}
