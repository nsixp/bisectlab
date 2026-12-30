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

export type DatasetSummary = {
  source: string;
  generated_at: string;
  total_rows: number;
  valid_price_rows: number;
  sampled_rows: number;
  skipped_rows: number;
  sample_seed: number;
  min_price: number;
  max_price: number;
  categories: number;
};

export async function loadSummary(): Promise<DatasetSummary> {
  const response = await fetch('/data/summary.json');
  if (!response.ok) throw new Error(`gagal memuat ringkasan: ${response.status}`);
  return (await response.json()) as DatasetSummary;
}
