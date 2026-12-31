#!/usr/bin/env python3
"""Ubah CSV Amazon Products (359 MB) menjadi sampel JSON yang ringan.

Hanya baris dengan price > 0 yang dipertahankan. Sampel diambil dengan
reservoir sampling supaya memori yang dipakai tetap O(n_sampel), bukan
O(seluruh dataset).
"""

import argparse
import csv
import json
import math
import random
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--csv",
        type=Path,
        default=PROJECT_ROOT.parent / "amazon_products.csv",
        help="lokasi CSV sumber",
    )
    parser.add_argument(
        "--out",
        type=Path,
        default=PROJECT_ROOT / "public" / "data" / "products.json",
        help="lokasi JSON sampel",
    )
    parser.add_argument(
        "--summary",
        type=Path,
        default=PROJECT_ROOT / "public" / "data" / "summary.json",
        help="lokasi JSON ringkasan",
    )
    parser.add_argument("--n", type=int, default=100_000, help="jumlah sampel")
    parser.add_argument("--seed", type=int, default=42, help="seed sampling")
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    if args.n <= 0:
        raise ValueError("--n harus bilangan bulat positif (> 0)")

    rng = random.Random(args.seed)

    reservoir: list[dict[str, object]] = []
    total = 0
    valid = 0
    skipped = 0
    min_price = float("inf")
    max_price = float("-inf")
    categories: Counter[int] = Counter()

    with args.csv.open(newline="", encoding="utf-8-sig") as handle:
        for row in csv.DictReader(handle):
            total += 1
            try:
                asin = row["asin"].strip()
                title = row["title"].strip()
                price = float(row["price"])
                stars = float(row["stars"])
                reviews = int(row["reviews"])
                category_id = int(row["category_id"])
            except (AttributeError, KeyError, TypeError, ValueError):
                skipped += 1
                continue

            if (
                not asin
                or not math.isfinite(price)
                or price <= 0
                or not math.isfinite(stars)
            ):
                skipped += 1
                continue

            product = {
                "asin": asin,
                "title": title,
                "price": price,
                "stars": stars,
                "reviews": reviews,
                "category_id": category_id,
            }

            valid += 1
            min_price = min(min_price, price)
            max_price = max(max_price, price)
            categories[category_id] += 1

            if len(reservoir) < args.n:
                reservoir.append(product)
            else:
                index = rng.randrange(valid)
                if index < args.n:
                    reservoir[index] = product

    if valid == 0:
        min_price = 0.0
        max_price = 0.0

    sample_prices = [float(item["price"]) for item in reservoir]  # type: ignore[arg-type]
    sample_min_price = min(sample_prices) if sample_prices else 0.0
    sample_max_price = max(sample_prices) if sample_prices else 0.0

    reservoir.sort(key=lambda item: str(item["asin"]))

    args.out.parent.mkdir(parents=True, exist_ok=True)
    with args.out.open("w", encoding="utf-8") as handle:
        json.dump(
            reservoir,
            handle,
            ensure_ascii=False,
            separators=(",", ":"),
            allow_nan=False,
        )

    summary = {
        "source": args.csv.name,
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "total_rows": total,
        "valid_price_rows": valid,
        "sampled_rows": len(reservoir),
        "skipped_rows": skipped,
        "sample_seed": args.seed,
        "min_price": min_price,
        "max_price": max_price,
        "sample_min_price": sample_min_price,
        "sample_max_price": sample_max_price,
        "categories": len(categories),
    }
    with args.summary.open("w", encoding="utf-8") as handle:
        json.dump(summary, handle, indent=2, ensure_ascii=False, allow_nan=False)

    size_mb = args.out.stat().st_size / 1_000_000
    print(f"baris dibaca     : {total:,}")
    print(f"price > 0        : {valid:,}")
    print(f"baris dilewati   : {skipped:,}")
    print(f"sampel ditulis   : {len(reservoir):,} -> {args.out} ({size_mb:.1f} MB)")
    print(f"rentang harga    : {min_price:.2f} .. {max_price:.2f}")
    print(f"kategori         : {len(categories)}")
    print(f"ringkasan        : {args.summary}")


if __name__ == "__main__":
    main()
