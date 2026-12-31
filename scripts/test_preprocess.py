import csv
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPT_PATH = Path(__file__).resolve().parent / "preprocess.py"


class PreprocessTest(unittest.TestCase):
    def test_filters_invalid_and_nan_and_writes_sample_bounds(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            tmp_dir = Path(tmp)
            csv_path = tmp_dir / "input.csv"
            out_path = tmp_dir / "products.json"
            summary_path = tmp_dir / "summary.json"

            with csv_path.open("w", newline="", encoding="utf-8-sig") as f:
                writer = csv.writer(f)
                writer.writerow(
                    ["asin", "title", "price", "stars", "reviews", "category_id"]
                )
                writer.writerow(["B002", " Item B ", "20.5", "4.5", "10", "1"])
                writer.writerow(["B001", "Item A", "10.0", "4.0", "5", "2"])
                writer.writerow(["B003", "Zero", "0", "4.0", "1", "1"])
                writer.writerow(["B004", "Neg", "-5", "4.0", "1", "1"])
                writer.writerow(["B005", "NaNPrice", "nan", "4.0", "1", "1"])
                writer.writerow(["", "NoAsin", "12.0", "4.0", "1", "1"])

            subprocess.run(
                [
                    sys.executable,
                    str(SCRIPT_PATH),
                    "--csv",
                    str(csv_path),
                    "--out",
                    str(out_path),
                    "--summary",
                    str(summary_path),
                    "--n",
                    "10",
                    "--seed",
                    "42",
                ],
                check=True,
                capture_output=True,
                text=True,
            )

            products = json.loads(out_path.read_text(encoding="utf-8"))
            summary = json.loads(summary_path.read_text(encoding="utf-8"))

            self.assertEqual([p["asin"] for p in products], ["B001", "B002"])
            self.assertEqual(summary["total_rows"], 6)
            self.assertEqual(summary["valid_price_rows"], 2)
            self.assertEqual(summary["skipped_rows"], 4)
            self.assertEqual(summary["sampled_rows"], 2)
            self.assertEqual(summary["sample_min_price"], 10.0)
            self.assertEqual(summary["sample_max_price"], 20.5)

    def test_rejects_non_positive_n(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            tmp_dir = Path(tmp)
            csv_path = tmp_dir / "input.csv"
            csv_path.write_text(
                "asin,title,price,stars,reviews,category_id\n", encoding="utf-8"
            )
            res = subprocess.run(
                [
                    sys.executable,
                    str(SCRIPT_PATH),
                    "--csv",
                    str(csv_path),
                    "--n",
                    "0",
                ],
                capture_output=True,
                text=True,
            )
            self.assertNotEqual(res.returncode, 0)


if __name__ == "__main__":
    unittest.main()
