"""Generate a SAMPLE (synthetic) e-commerce sales dataset for practice.
Not real company data. Fixed seed so the file is reproducible.
Deliberately includes data-quality problems for the cleaning step."""
import numpy as np, pandas as pd, sys

rng = np.random.default_rng(42)
OUT = sys.argv[1]

catalog = {
    "Electronics": [("Wireless Earbuds", 1499), ("Smart Watch", 2999), ("Bluetooth Speaker", 1999),
                    ("Power Bank 10000mAh", 899), ("USB-C Charger", 599)],
    "Fashion": [("Men's Cotton T-Shirt", 499), ("Women's Kurti", 799), ("Denim Jeans", 1299),
                ("Running Shoes", 1899), ("Leather Wallet", 699)],
    "Home & Kitchen": [("Non-stick Frying Pan", 899), ("Steel Water Bottle", 399), ("Mixer Grinder", 2799),
                       ("Bedsheet Set", 999), ("Storage Containers", 549)],
    "Beauty & Personal Care": [("Face Wash", 249), ("Hair Dryer", 1199), ("Moisturiser", 349),
                               ("Perfume", 899), ("Trimmer", 1499)],
    "Books": [("Python Programming Guide", 599), ("Data Science Handbook", 799), ("Novel (Paperback)", 299),
              ("Exam Preparation Book", 449), ("Children's Story Book", 199)],
    "Sports & Fitness": [("Yoga Mat", 699), ("Dumbbell Set", 1599), ("Cricket Bat", 1299),
                         ("Skipping Rope", 199), ("Football", 599)],
}
cat_weights = [0.22, 0.24, 0.17, 0.14, 0.11, 0.12]
regions = ["North", "South", "East", "West"]
payments = ["UPI", "Credit Card", "Debit Card", "Cash on Delivery", "Net Banking"]
pay_w = [0.40, 0.18, 0.14, 0.18, 0.10]
# Monthly demand pattern (festive season Oct-Nov higher)
month_w = np.array([0.070, 0.065, 0.075, 0.072, 0.078, 0.074, 0.076, 0.082, 0.085, 0.110, 0.120, 0.093])
month_w = month_w / month_w.sum()

N = 985
rows = []
for i in range(N):
    m = rng.choice(12, p=month_w) + 1
    day = rng.integers(1, 29)
    date = pd.Timestamp(2025, m, day)
    cat = rng.choice(list(catalog), p=cat_weights)
    prod, price = catalog[cat][rng.integers(0, 5)]
    qty = int(rng.choice([1, 1, 1, 1, 2, 2, 2, 3, 3, 4, 5]))
    disc = float(rng.choice([0, 0, 0, 0.05, 0.10, 0.10, 0.15, 0.20]))
    rows.append({
        "Order_ID": f"ORD{10001 + i}",
        "Order_Date": date.strftime("%Y-%m-%d"),
        "Customer_ID": f"CUST{rng.integers(1, 420):04d}",
        "Region": rng.choice(regions, p=[0.27, 0.31, 0.18, 0.24]),
        "Category": cat,
        "Product": prod,
        "Quantity": qty,
        "Unit_Price": price,
        "Discount": disc,
        "Payment_Method": rng.choice(payments, p=pay_w),
    })
df = pd.DataFrame(rows).sort_values("Order_Date").reset_index(drop=True)
df["Order_ID"] = [f"ORD{10001 + i}" for i in range(len(df))]

# ---- inject data-quality problems ----
idx = rng.permutation(len(df))
p = 0
def take(n):
    global p
    out = idx[p:p + n]; p += n; return out

df = df.astype({"Quantity": "object", "Unit_Price": "object", "Order_Date": "object"})
for k in take(40):   # inconsistent category text
    c = df.at[k, "Category"]
    df.at[k, "Category"] = rng.choice([c.lower(), f"  {c} ", c.upper(),
                                       c.replace("&", "and")])
for k in take(25):   # inconsistent payment text
    if df.at[k, "Payment_Method"] == "Cash on Delivery":
        df.at[k, "Payment_Method"] = "COD"
    else:
        df.at[k, "Payment_Method"] = df.at[k, "Payment_Method"].lower()
for k in take(30):   # dates in DD/MM/YYYY format
    d = pd.Timestamp(df.at[k, "Order_Date"]); df.at[k, "Order_Date"] = d.strftime("%d/%m/%Y")
for k in take(9):    # missing region
    df.at[k, "Region"] = ""
for k in take(8):    # missing unit price (recoverable from catalog)
    df.at[k, "Unit_Price"] = ""
for k in take(6):    # missing quantity (not recoverable)
    df.at[k, "Quantity"] = ""
for k in take(5):    # invalid quantity
    df.at[k, "Quantity"] = int(rng.choice([0, -1, -2]))

# raw revenue column as recorded by the source system (blank when inputs missing)
def rev(r):
    try:
        return round(float(r["Quantity"]) * float(r["Unit_Price"]) * (1 - r["Discount"]), 2)
    except (TypeError, ValueError):
        return ""
df["Revenue"] = df.apply(rev, axis=1)

dups = df.iloc[rng.choice(len(df), 15, replace=False)]   # exact duplicate records
df = pd.concat([df, dups]).sort_values("Order_ID", kind="stable").reset_index(drop=True)
df.to_csv(OUT, index=False)
print(df.shape)
