import { notFound } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { loadProduct } from "@/lib/products/loadProduct";

type ProductImagePageParams = { id: string };

export async function generateMetadata({
  params,
}: {
  params: Promise<ProductImagePageParams>;
}): Promise<Metadata> {
  await connection();
  const { id } = await params;
  const product = await loadProduct(id);
  return { title: product ? `Zdjęcie: ${product.name}` : "Nie znaleziono produktu" };
}

// Dedykowana strona na wypadek bezpośredniego wejścia/odświeżenia pod tym adresem
// (poza przechwyceniem przez trasę @modal/(.)image — patrz layout [id]).
export default async function ProductImagePage({
  params,
}: {
  params: Promise<ProductImagePageParams>;
}) {
  await connection();
  const { id } = await params;
  const product = await loadProduct(id);
  if (!product) notFound();

  return (
    <div className="mx-auto max-w-2xl">
      <Link href={`/product-list/${product.id}`} className="mb-4 inline-block text-sm text-blue-700 underline">
        ← Powrót do szczegółów produktu
      </Link>
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded bg-gray-100">
        <Image src={product.image} alt={product.name} fill sizes="100vw" />
      </div>
    </div>
  );
}
