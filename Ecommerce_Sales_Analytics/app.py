"""Streamlit E-Commerce Sales Performance Analytics Dashboard."""

from __future__ import annotations

from io import BytesIO
from pathlib import Path
import json

import pandas as pd
import streamlit as st

from analysis import (
    compute_kpis,
    generate_insights,
    prepare_clean_dataframe,
    summarize_dimension,
    summarize_monthly,
    summarize_products,
)
from data_processing import clean_raw_dataset, inspect_raw_dataset
from visualizations import fig_bar, fig_donut, fig_monthly_trend

st.set_page_config(
    page_title="E-Commerce Sales Performance Analytics Dashboard",
    layout="wide",
    initial_sidebar_state="expanded",
)

st.markdown(
    """
    <style>
      .stApp { background-color: #F8FAFC; color: #1E293B; }
      div[data-testid="stMetric"] {
        background: #FFFFFF;
        border: 1px solid #E2E8F0;
        border-radius: 12px;
        padding: 14px 16px;
      }
    </style>
    """,
    unsafe_allow_html=True,
)

BASE_DIR = Path(__file__).resolve().parent
RAW_PATH = BASE_DIR / "data" / "raw_dataset.csv"
CLEAN_PATH = BASE_DIR / "data" / "clean_dataset.csv"

st.title("E-Commerce Sales Performance Analytics Dashboard")
st.caption("Transforming raw sales data into actionable business insights.")

raw_df = pd.read_csv(RAW_PATH)
clean_df = prepare_clean_dataframe(pd.read_csv(CLEAN_PATH))

section = st.sidebar.radio(
    "Navigation",
    [
        "Overview Dashboard",
        "Product-Wise Sales Analysis",
        "Category-Wise Sales Analysis",
        "Time-Based Sales Analysis",
        "Region-Wise Sales Analysis",
        "Payment Method Analysis",
        "Discount & Pricing Analysis",
        "Data Cleaning & Validation",
        "Automated Insights",
        "Project Info & Exports",
    ],
)

# Global Filters
st.sidebar.markdown("---")
st.sidebar.subheader("Global Filters")
cats = sorted(clean_df["Category"].unique().tolist())
regs = sorted(clean_df["Region"].unique().tolist())
pays = sorted(clean_df["Payment_Method"].unique().tolist())
sel_cats = st.sidebar.multiselect("Categories", cats, default=cats)
sel_regs = st.sidebar.multiselect("Regions", regs, default=regs)
sel_pays = st.sidebar.multiselect("Payment Methods", pays, default=pays)

filtered_df = clean_df[
    clean_df["Category"].isin(sel_cats)
    & clean_df["Region"].isin(sel_regs)
    & clean_df["Payment_Method"].isin(sel_pays)
].copy()

kpis = compute_kpis(filtered_df)
prod_df = summarize_products(filtered_df)
cat_df = summarize_dimension(filtered_df, "Category")
mon_df = summarize_monthly(filtered_df)
reg_df = summarize_dimension(filtered_df, "Region")
pay_df = summarize_dimension(filtered_df, "Payment_Method").sort_values("Orders", ascending=False)

if section == "Overview Dashboard":
    c1, c2, c3, c4 = st.columns(4)
    c1.metric("Total Revenue", f"Rs. {kpis['total_revenue']:,.2f}")
    c2.metric("Total Orders", f"{kpis['total_orders']:,}")
    c3.metric("Units Sold", f"{kpis['total_units']:,}")
    c4.metric("Average Order Value", f"Rs. {kpis['avg_order_value']:,.2f}")

    c5, c6, c7, c8 = st.columns(4)
    c5.metric("Average Selling Price", f"Rs. {kpis['avg_selling_price']:,.2f}")
    c6.metric("Total Customers", f"{kpis['unique_customers']:,}")
    c7.metric("Categories", f"{kpis['total_categories']}")
    c8.metric("Avg Discount", f"{kpis['avg_discount_pct']}%")

    col_a, col_b = st.columns(2)
    col_a.plotly_chart(fig_monthly_trend(mon_df), use_container_width=True)
    col_b.plotly_chart(fig_bar(cat_df, "Category", "Revenue", "Total Revenue by Category"), use_container_width=True)

elif section == "Product-Wise Sales Analysis":
    st.plotly_chart(
        fig_bar(prod_df.head(10).iloc[::-1], "Total_Revenue", "Product", "Top 10 Revenue Products", orientation="h"),
        use_container_width=True,
    )
    st.dataframe(prod_df, use_container_width=True)

elif section == "Category-Wise Sales Analysis":
    col_a, col_b = st.columns(2)
    col_a.plotly_chart(fig_bar(cat_df, "Category", "Revenue", "Revenue by Category"), use_container_width=True)
    col_b.plotly_chart(fig_donut(cat_df, "Category", "Revenue", "Category Revenue Share"), use_container_width=True)
    st.dataframe(cat_df, use_container_width=True)

elif section == "Time-Based Sales Analysis":
    st.plotly_chart(fig_monthly_trend(mon_df), use_container_width=True)
    st.dataframe(mon_df, use_container_width=True)

elif section == "Region-Wise Sales Analysis":
    col_a, col_b = st.columns(2)
    col_a.plotly_chart(fig_bar(reg_df, "Region", "Revenue", "Revenue by Region"), use_container_width=True)
    col_b.plotly_chart(fig_donut(reg_df, "Region", "Revenue", "Regional Revenue Share"), use_container_width=True)
    st.dataframe(reg_df, use_container_width=True)

elif section == "Payment Method Analysis":
    col_a, col_b = st.columns(2)
    col_a.plotly_chart(fig_bar(pay_df, "Orders", "Payment_Method", "Orders by Payment Method", orientation="h", color="#C55A11"), use_container_width=True)
    col_b.plotly_chart(fig_donut(pay_df, "Payment_Method", "Orders", "Payment Method Distribution"), use_container_width=True)
    st.dataframe(pay_df, use_container_width=True)

elif section == "Discount & Pricing Analysis":
    filtered_df["Gross"] = filtered_df["Quantity"] * filtered_df["Unit_Price"]
    st.metric("Gross Revenue Before Discount", f"Rs. {filtered_df['Gross'].sum():,.2f}")
    st.metric("Net Revenue After Discount", f"Rs. {filtered_df['Revenue'].sum():,.2f}")
    st.dataframe(
        filtered_df.groupby("Discount", as_index=False).agg(Orders=("Order_ID", "count"), Revenue=("Revenue", "sum")),
        use_container_width=True,
    )

elif section == "Data Cleaning & Validation":
    insp = inspect_raw_dataset(raw_df)
    cleaned_pipe, cleaning_log = clean_raw_dataset(raw_df)
    st.subheader("Raw Dataset Inspection")
    st.json(insp)
    st.subheader("8-Step Cleaning Log")
    st.dataframe(pd.DataFrame(cleaning_log), use_container_width=True)
    st.metric("Pipeline Clean Rows", len(cleaned_pipe))

elif section == "Automated Insights":
    ins = generate_insights(filtered_df)
    st.subheader("Analytical Findings")
    for f in ins["findings"]:
        st.write(f"- {f}")
    st.subheader("Strategic Recommendations")
    for r in ins["recommendations"]:
        st.write(f"- {r}")

elif section == "Project Info & Exports":
    csv_bytes = filtered_df.drop(columns=["Order_Date_dt"], errors="ignore").to_csv(index=False).encode("utf-8")
    st.download_button("Download Filtered CSV", data=csv_bytes, file_name="ecommerce_sales_filtered.csv", mime="text/csv")
    xlsx_path = BASE_DIR / "outputs" / "sales_analysis.xlsx"
    if xlsx_path.exists():
        st.download_button(
            "Download Complete Excel Workbook (.xlsx)",
            data=xlsx_path.read_bytes(),
            file_name="sales_analysis.xlsx",
            mime="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        )
