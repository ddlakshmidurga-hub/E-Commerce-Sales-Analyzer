"""Unit tests for Ecommerce_Sales_Analytics Python modules."""

from pathlib import Path
import unittest


class TestPythonDeliverablesStructure(unittest.TestCase):
    def test_files_present(self) -> None:
        base = Path(__file__).resolve().parent.parent
        for rel in [
            "app.py",
            "data_processing.py",
            "analysis.py",
            "visualizations.py",
            "requirements.txt",
            "README.md",
            "data/raw_dataset.csv",
            "data/clean_dataset.csv",
            "outputs/cleaned_dataset.csv",
            "outputs/sales_analysis.xlsx",
        ]:
            self.assertTrue((base / rel).exists(), f"Missing deliverable: {rel}")


if __name__ == "__main__":
    unittest.main()
