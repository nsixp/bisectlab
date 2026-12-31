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

function isValidProduct(value: unknown): value is Product {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.asin === 'string' &&
    typeof item.title === 'string' &&
    typeof item.price === 'number' &&
    Number.isFinite(item.price) &&
    typeof item.stars === 'number' &&
    Number.isFinite(item.stars) &&
    typeof item.reviews === 'number' &&
    Number.isFinite(item.reviews) &&
    typeof item.category_id === 'number' &&
    Number.isFinite(item.category_id)
  );
}

function isValidSummary(value: unknown): value is DatasetSummary {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.source === 'string' &&
    typeof item.generated_at === 'string' &&
    typeof item.total_rows === 'number' &&
    Number.isFinite(item.total_rows) &&
    typeof item.valid_price_rows === 'number' &&
    Number.isFinite(item.valid_price_rows) &&
    typeof item.sampled_rows === 'number' &&
    Number.isFinite(item.sampled_rows) &&
    typeof item.skipped_rows === 'number' &&
    Number.isFinite(item.skipped_rows) &&
    typeof item.sample_seed === 'number' &&
    Number.isFinite(item.sample_seed) &&
    typeof item.min_price === 'number' &&
    Number.isFinite(item.min_price) &&
    typeof item.max_price === 'number' &&
    Number.isFinite(item.max_price) &&
    typeof item.categories === 'number' &&
    Number.isFinite(item.categories)
  );
}

export function buildPriceDataset(products: readonly Product[]): PriceDataset {
  const valid = products.filter((product) => Number.isFinite(product.price));
  const sorted = valid.sort((a, b) => {
    if (a.price !== b.price) return a.price - b.price;
    return a.asin < b.asin ? -1 : a.asin > b.asin ? 1 : 0;
  });

  return {
    products: sorted,
    prices: sorted.map((product) => product.price),
  };
}

export async function loadProducts(): Promise<Product[]> {
  const response = await fetch('/data/products.json');
  if (!response.ok) throw new Error(`gagal memuat data: ${response.status}`);
  const data: unknown = await response.json();
  if (!Array.isArray(data) || (data.length > 0 && !isValidProduct(data[0]))) {
    throw new Error('format data produk tidak valid');
  }
  return data as Product[];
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
  sample_min_price?: number;
  sample_max_price?: number;
  categories: number;
};

export async function loadSummary(): Promise<DatasetSummary> {
  const response = await fetch('/data/summary.json');
  if (!response.ok) throw new Error(`gagal memuat ringkasan: ${response.status}`);
  const data: unknown = await response.json();
  if (!isValidSummary(data)) {
    throw new Error('format ringkasan dataset tidak valid');
  }
  return data;
}
