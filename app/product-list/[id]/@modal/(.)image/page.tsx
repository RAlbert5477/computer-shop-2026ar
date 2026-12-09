import { notFound } from "next/navigation";
import { connection } from "next/server";
import { loadProduct } from "@/lib/products/loadProduct";
import ImageModal from "@/components/ImageModal";

type InterceptedImageParams = { id: string };

export default async function InterceptedImageModal({
  params,
}: {
  params: Promise<InterceptedImageParams>;
}) {
  await connection();
  const { id } = await params;
  const product = await loadProduct(id);
  if (!product) notFound();

  return <ImageModal src={product.image} alt={product.name} />;
}
