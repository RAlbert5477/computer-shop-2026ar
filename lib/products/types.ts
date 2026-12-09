export type ProductType = "cpu" | "gpu" | "ram" | "disk";

export interface Product {
  id: number;
  code: string;
  name: string;
  type: ProductType;
  /** Cena w groszach (liczba całkowita), np. 129900 = 1299,00 zł */
  price: number;
  /** Stan magazynowy (sztuki) */
  amount: number;
  description: string;
  /** Data w formacie ISO 8601 */
  date: string;
  /** Ścieżka do obrazka w /public */
  image: string;
}

export type ProductSort = "name" | "newest";
export type ProductStock = "available" | "unavailable";

export interface ProductCriteria {
  type?: ProductType;
  stock?: ProductStock;
  sort?: ProductSort;
}

export interface ProductRepository {
  getProducts(criteria?: ProductCriteria): Promise<Product[]>;
  getProductById(id: number): Promise<Product | null>;
}
