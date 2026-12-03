# E-Commerce Sales Performance Analytics Dashboard (Python / Streamlit Package)

> **Transforming raw sales data into actionable business insights.**

Companion Python & Streamlit project deliverable reproducing and extending **Chapter IV: Project Work — E-Commerce Sales Performance Analysis** (Averixis Solutions Pvt. Ltd.).

## Folder Structure

```
Ecommerce_Sales_Analytics/
├── app.py                  # Main Streamlit multi-section BI application
├── data_processing.py      # Raw inspection & 8-step Pandas cleaning pipeline
├── analysis.py             # KPIs, descriptive stats, group summaries, insights & validation
├── visualizations.py       # Interactive Plotly chart builders
├── requirements.txt        # Python dependencies
├── README.md
├── data/
│   ├── raw_dataset.csv     # Original raw dataset (1,000 rows x 11 cols)
│   └── clean_dataset.csv   # Validated clean dataset (974 rows x 12 cols)
├── notebooks/
│   └── Ecommerce_Sales_Analysis.ipynb
├── assets/images/          # Report & notebook reference PNGs
├── outputs/
│   ├── cleaned_dataset.csv
│   └── sales_analysis.xlsx # Multi-sheet Excel workbook with SUMIF/COUNTIF/AVERAGEIF formulas
└── tests/
    └── test_app.py
```

## Setup & Execution

```bash
cd Ecommerce_Sales_Analytics
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
streamlit run app.py
```

## Running Tests

```bash
pytest tests/test_app.py
```
