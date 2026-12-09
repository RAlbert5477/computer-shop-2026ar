import { connection } from "next/server";
import Link from "next/link";
import Image from "next/image";
import { productRepository } from "@/lib/products/repository";
import { formatPriceFromGrosze } from "@/lib/products/format";

export default async function RecommendedPanel() {
  await connection();
  const all = await productRepository.getProducts({ sort: "name" });
  if (all.length === 0) return null;

  const pickedIndexes = [0, 16, 33];
  const byId = new Map<number, (typeof all)[number]>();
  for (const idx of pickedIndexes) {
    const product = all[idx] ?? all[0];
    byId.set(product.id, product);
  }
  const recommended = Array.from(byId.values());

  return (
    <div className="rounded border border-gray-200 p-4">
      <h2 className="mb-3 text-sm font-semibold uppercase text-gray-500">Polecane</h2>
      <ul className="flex list-none flex-col gap-3 p-0">
        {recommended.map((product) => (
          <li key={product.id}>
            <Link
              href={`/product-list/${product.id}`}
              className="flex items-center gap-2 text-sm text-gray-800 hover:text-blue-700"
            >
              <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded bg-gray-100">
                <Image src={product.image} alt="" fill sizes="40px" />
              </span>
              <span className="flex flex-col">
                <span>{product.name}</span>
                <span className="text-xs text-gray-500">{formatPriceFromGrosze(product.price)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
