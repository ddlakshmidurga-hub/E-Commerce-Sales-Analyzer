"""Data loading, raw quality inspection, and 8-step cleaning pipeline."""

from __future__ import annotations

from pathlib import Path
from typing import Any, Dict, List, Tuple

import pandas as pd

CANONICAL_CATEGORIES = [
    "Electronics",
    "Fashion",
    "Home & Kitchen",
    "Beauty & Personal Care",
    "Books",
    "Sports & Fitness",
]

CATEGORY_MAP = {c.lower(): c for c in CANONICAL_CATEGORIES}

PAYMENT_MAP = {
    "upi": "UPI",
    "credit card": "Credit Card",
    "debit card": "Debit Card",
    "cod": "Cash on Delivery",
    "cash on delivery": "Cash on Delivery",
    "net banking": "Net Banking",
}


def load_csv(path_or_buffer: Any) -> pd.DataFrame:
    return pd.read_csv(path_or_buffer)


def inspect_raw_dataset(raw_df: pd.DataFrame) -> Dict[str, Any]:
    missing = raw_df.isna().sum()
    missing_by_col = {str(k): int(v) for k, v in missing[missing > 0].items()}
    dmy_count = int(raw_df["Order_Date"].astype(str).str.contains("/", na=False).sum())
    qty_num = pd.to_numeric(raw_df["Quantity"], errors="coerce")
    non_pos_qty = int((qty_num <= 0).sum())
    return {
        "raw_rows": int(len(raw_df)),
        "raw_cols": int(raw_df.shape[1]),
        "missing_by_column": missing_by_col,
        "raw_duplicates": int(raw_df.duplicated().sum()),
        "raw_category_labels": int(raw_df["Category"].nunique(dropna=True)),
        "raw_payment_labels": int(raw_df["Payment_Method"].nunique(dropna=True)),
        "dmy_dates_count": dmy_count,
        "zero_or_negative_qty_count": non_pos_qty,
    }


def _standardise_category(val: Any) -> Any:
    if pd.isna(val):
        return val
    text = str(val).strip().lower().replace(" and ", " & ")
    return CATEGORY_MAP.get(text, str(val).strip().title().replace(" And ", " & "))


def _standardise_payment(val: Any) -> Any:
    if pd.isna(val):
        return val
    text = str(val).strip().lower()
    return PAYMENT_MAP.get(text, str(val).strip().title())


def clean_raw_dataset(raw_df: pd.DataFrame) -> Tuple[pd.DataFrame, List[Dict[str, Any]]]:
    required = ["Order_ID", "Order_Date", "Category", "Quantity", "Unit_Price"]
    for col in required:
        if col not in raw_df.columns:
            raise ValueError(f"Missing required column: {col}")

    df = raw_df.copy()
    log: List[Dict[str, Any]] = []

    # 1. Remove exact duplicate rows
    before = len(df)
    df = df.drop_duplicates().copy()
    log.append({"step": "Removed exact duplicate rows", "rows_affected": int(before - len(df))})

    # 2. Standardise Category labels
    orig_cat = df["Category"].astype(str)
    df["Category"] = df["Category"].apply(_standardise_category)
    log.append(
        {
            "step": "Standardised inconsistent category labels",
            "rows_affected": int((orig_cat != df["Category"].astype(str)).sum()),
        }
    )

    # 3. Standardise Payment_Method labels
    orig_pay = df["Payment_Method"].astype(str)
    df["Payment_Method"] = df["Payment_Method"].apply(_standardise_payment)
    log.append(
        {
            "step": "Standardised payment-method labels",
            "rows_affected": int((orig_pay != df["Payment_Method"].astype(str)).sum()),
        }
    )

    # 4. Normalise DD/MM/YYYY dates to YYYY-MM-DD
    dmy_mask = df["Order_Date"].astype(str).str.contains("/", na=False)
    df["Order_Date"] = pd.to_datetime(df["Order_Date"], dayfirst=True, format="mixed")
    log.append(
        {
            "step": "Converted DD/MM/YYYY dates to a single date format",
            "rows_affected": int(dmy_mask.sum()),
        }
    )

    # 5. Fill missing Region with 'Unknown'
    reg_blank = df["Region"].isna() | (df["Region"].astype(str).str.strip() == "")
    df.loc[reg_blank, "Region"] = "Unknown"
    log.append({"step": 'Filled missing Region with "Unknown"', "rows_affected": int(reg_blank.sum())})

    # 6. Fill missing Unit_Price using mode per Product
    df["Unit_Price"] = pd.to_numeric(df["Unit_Price"], errors="coerce")
    price_blank = df["Unit_Price"].isna()
    std_price = df.groupby("Product")["Unit_Price"].agg(lambda s: s.mode().iloc[0] if not s.mode().empty else 0.0)
    df.loc[price_blank, "Unit_Price"] = df.loc[price_blank, "Product"].map(std_price)
    log.append(
        {
            "step": "Filled missing Unit_Price from product list price",
            "rows_affected": int(price_blank.sum()),
        }
    )

    # 7. Remove rows with missing Quantity
    df["Quantity"] = pd.to_numeric(df["Quantity"], errors="coerce")
    before = len(df)
    df = df.dropna(subset=["Quantity"]).copy()
    log.append({"step": "Removed rows with missing Quantity", "rows_affected": int(before - len(df))})

    # 8. Remove rows with zero or negative Quantity
    before = len(df)
    df = df[df["Quantity"] > 0].copy()
    log.append(
        {
            "step": "Removed rows with zero or negative Quantity",
            "rows_affected": int(before - len(df)),
        }
    )

    df["Quantity"] = df["Quantity"].astype(int)
    df["Discount"] = pd.to_numeric(df["Discount"], errors="coerce").fillna(0.0)
    df["Revenue"] = (df["Quantity"] * df["Unit_Price"] * (1.0 - df["Discount"])).round(2)
    df["Month"] = df["Order_Date"].dt.strftime("%Y-%m")
    df["Order_Date"] = df["Order_Date"].dt.strftime("%Y-%m-%d")
    df = df.sort_values(["Order_Date", "Order_ID"]).reset_index(drop=True)
    return df, log
