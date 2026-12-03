"""Analytical computations, filtering, validation checks, and automated insights."""

from __future__ import annotations

from typing import Any, Dict, List

import pandas as pd


def prepare_clean_dataframe(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    out["Order_Date_dt"] = pd.to_datetime(out["Order_Date"])
    out["Quantity"] = pd.to_numeric(out["Quantity"], errors="coerce").fillna(0).astype(int)
    out["Unit_Price"] = pd.to_numeric(out["Unit_Price"], errors="coerce").fillna(0.0)
    out["Discount"] = pd.to_numeric(out["Discount"], errors="coerce").fillna(0.0)
    if "Revenue" not in out.columns:
        out["Revenue"] = (out["Quantity"] * out["Unit_Price"] * (1.0 - out["Discount"])).round(2)
    else:
        out["Revenue"] = pd.to_numeric(out["Revenue"], errors="coerce").fillna(0.0).round(2)
    if "Month" not in out.columns:
        out["Month"] = out["Order_Date_dt"].dt.strftime("%Y-%m")
    return out


def compute_kpis(df: pd.DataFrame) -> Dict[str, Any]:
    if df.empty:
        return {
            "total_revenue": 0.0,
            "total_orders": 0,
            "total_units": 0,
            "avg_order_value": 0.0,
            "avg_selling_price": 0.0,
            "unique_customers": 0,
            "total_categories": 0,
            "avg_discount_pct": 0.0,
        }
    total_rev = round(float(df["Revenue"].sum()), 2)
    total_orders = int(len(df))
    total_units = int(df["Quantity"].sum())
    return {
        "total_revenue": total_rev,
        "total_orders": total_orders,
        "total_units": total_units,
        "avg_order_value": round(total_rev / total_orders, 2),
        "avg_selling_price": round(total_rev / total_units, 2) if total_units else 0.0,
        "unique_customers": int(df["Customer_ID"].nunique()) if "Customer_ID" in df.columns else 0,
        "total_categories": int(df["Category"].nunique()),
        "avg_discount_pct": round(float(df["Discount"].mean()) * 100.0, 2),
    }


def summarize_products(df: pd.DataFrame) -> pd.DataFrame:
    total_rev = float(df["Revenue"].sum())
    grouped = (
        df.groupby(["Product", "Category"], as_index=False)
        .agg(
            Quantity_Sold=("Quantity", "sum"),
            Total_Revenue=("Revenue", "sum"),
            Orders=("Order_ID", "count"),
            List_Price=("Unit_Price", "mean"),
        )
        .sort_values("Total_Revenue", ascending=False)
    )
    grouped["Total_Revenue"] = grouped["Total_Revenue"].round(2)
    grouped["Avg_Selling_Price"] = (grouped["Total_Revenue"] / grouped["Quantity_Sold"]).round(2)
    grouped["Revenue_Share_Pct"] = (
        (grouped["Total_Revenue"] / total_rev) * 100.0 if total_rev > 0 else 0.0
    ).round(2)
    return grouped


def summarize_dimension(df: pd.DataFrame, col: str) -> pd.DataFrame:
    total_rev = float(df["Revenue"].sum())
    grouped = (
        df.groupby(col, as_index=False)
        .agg(
            Orders=("Order_ID", "count"),
            Units=("Quantity", "sum"),
            Revenue=("Revenue", "sum"),
            Avg_Order_Value=("Revenue", "mean"),
        )
        .sort_values("Revenue", ascending=False)
    )
    grouped["Revenue"] = grouped["Revenue"].round(2)
    grouped["Avg_Order_Value"] = grouped["Avg_Order_Value"].round(2)
    grouped["Revenue_Share_Pct"] = (
        (grouped["Revenue"] / total_rev) * 100.0 if total_rev > 0 else 0.0
    ).round(2)
    return grouped


def summarize_monthly(df: pd.DataFrame) -> pd.DataFrame:
    total_rev = float(df["Revenue"].sum())
    grouped = (
        df.groupby("Month", as_index=False)
        .agg(
            Orders=("Order_ID", "count"),
            Units=("Quantity", "sum"),
            Revenue=("Revenue", "sum"),
            Avg_Order_Value=("Revenue", "mean"),
        )
        .sort_values("Month")
    )
    grouped["Revenue"] = grouped["Revenue"].round(2)
    grouped["Avg_Order_Value"] = grouped["Avg_Order_Value"].round(2)
    grouped["MoM_Growth_Pct"] = (grouped["Revenue"].pct_change() * 100.0).round(2)
    grouped["Revenue_Share_Pct"] = (
        (grouped["Revenue"] / total_rev) * 100.0 if total_rev > 0 else 0.0
    ).round(2)
    return grouped


def generate_insights(df: pd.DataFrame) -> Dict[str, List[str]]:
    if df.empty:
        return {"findings": [], "recommendations": []}
    prod = summarize_products(df)
    cat = summarize_dimension(df, "Category")
    mon = summarize_monthly(df)
    reg = summarize_dimension(df, "Region")
    pay = summarize_dimension(df, "Payment_Method").sort_values("Orders", ascending=False)
    corr_disc = round(float(df["Discount"].corr(df["Quantity"])), 3)
    best_m = mon.sort_values("Revenue", ascending=False).iloc[0]
    worst_m = mon.sort_values("Revenue", ascending=True).iloc[0]

    findings = [
        f"Top product: {prod.iloc[0]['Product']} (Rs. {prod.iloc[0]['Total_Revenue']:,.2f}); Lowest: {prod.iloc[-1]['Product']} (Rs. {prod.iloc[-1]['Total_Revenue']:,.2f}).",
        f"Top revenue category: {cat.iloc[0]['Category']} ({cat.iloc[0]['Revenue_Share_Pct']}%); Most orders: {cat.sort_values('Orders', ascending=False).iloc[0]['Category']}.",
        f"Peak month: {best_m['Month']} (Rs. {best_m['Revenue']:,.2f}); Lowest month: {worst_m['Month']} (Rs. {worst_m['Revenue']:,.2f}).",
        f"Leading region: {reg.iloc[0]['Region']} ({reg.iloc[0]['Revenue_Share_Pct']}%); Leading payment: {pay.iloc[0]['Payment_Method']} ({pay.iloc[0]['Orders']} orders).",
        f"Discount vs. Quantity Pearson r = {corr_disc} (blanket markdowns do not increase units per order).",
    ]
    recommendations = [
        f"Inventory Planning: Scale Q3-Q4 stock for {cat.iloc[0]['Category']} and {prod.iloc[0]['Product']} ahead of {best_m['Month']}.",
        f"Cross-Selling: Bundle high-frequency {cat.sort_values('Orders', ascending=False).iloc[0]['Category']} orders with {cat.iloc[-1]['Category']} SKUs.",
        f"Discount Strategy: Replace flat discounts with minimum-quantity thresholds (3+ units).",
        f"Regional Focus: Expand marketing in lower-share territories and enforce checkout Region capture.",
    ]
    return {"findings": findings, "recommendations": recommendations}
