export type Product = {
  asin: string;
  title: string;
  price: number;
  stars: number;
  reviews: number;
  category_id: number;
};

export type PriceDataset = {
  products: Product[];
  prices: number[];
};

export function buildPriceDataset(products: readonly Product[]): PriceDataset {
  const sorted = [...products].sort(
    (a, b) => a.price - b.price || a.asin.localeCompare(b.asin),
  );

  return {
    products: sorted,
    prices: sorted.map((product) => product.price),
  };
}

export async function loadProducts(): Promise<Product[]> {
  const response = await fetch('/data/products.json');
  if (!response.ok) throw new Error(`gagal memuat data: ${response.status}`);
  return (await response.json()) as Product[];
}
