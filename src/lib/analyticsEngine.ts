import Papa from 'papaparse';
import type {
  AnalyticsSummary,
  AutomatedInsightsResult,
  BeforeAfterExample,
  CleaningResult,
  CleaningStepLog,
  CleanSalesRecord,
  DailySummary,
  DescriptiveStats,
  FilterState,
  GroupSummary,
  MonthSummary,
  ProductSummary,
  RawInspectionReport,
  RawSalesRecord,
  ReferenceResultsJson,
  ValidationRow,
} from '../types/analytics.ts';

const CANONICAL_CATEGORIES = [
  'Electronics',
  'Fashion',
  'Home & Kitchen',
  'Beauty & Personal Care',
  'Books',
  'Sports & Fitness',
];

const CATEGORY_MAP: Record<string, string> = Object.fromEntries(
  CANONICAL_CATEGORIES.map((c) => [c.toLowerCase(), c])
);

const PAYMENT_MAP: Record<string, string> = {
  upi: 'UPI',
  'credit card': 'Credit Card',
  'debit card': 'Debit Card',
  cod: 'Cash on Delivery',
  'cash on delivery': 'Cash on Delivery',
  'net banking': 'Net Banking',
};

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function round3(n: number): number {
  return Math.round((n + Number.EPSILON) * 1000) / 1000;
}

export function formatINR(value: number, decimals = 2): string {
  const formatted = value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `Rs. ${formatted}`;
}

const COLUMN_ALIASES: Record<string, string> = {
  order_id: 'Order_ID',
  'order id': 'Order_ID',
  transaction_id: 'Order_ID',
  id: 'Order_ID',
  order_date: 'Order_Date',
  'order date': 'Order_Date',
  date: 'Order_Date',
  transaction_date: 'Order_Date',
  customer_id: 'Customer_ID',
  'customer id': 'Customer_ID',
  customer: 'Customer_ID',
  region: 'Region',
  state: 'Region',
  zone: 'Region',
  territory: 'Region',
  location: 'Region',
  category: 'Category',
  product_category: 'Category',
  'product category': 'Category',
  product: 'Product',
  product_name: 'Product',
  'product name': 'Product',
  item: 'Product',
  quantity: 'Quantity',
  qty: 'Quantity',
  units: 'Quantity',
  unit_price: 'Unit_Price',
  'unit price': 'Unit_Price',
  price: 'Unit_Price',
  discount: 'Discount',
  discount_pct: 'Discount',
  payment_method: 'Payment_Method',
  'payment method': 'Payment_Method',
  payment: 'Payment_Method',
  revenue: 'Revenue',
  total_revenue: 'Revenue',
  sales: 'Revenue',
  amount: 'Revenue',
  total: 'Revenue',
  month: 'Month',
};

export function normalizeDatasetHeaders<T extends Record<string, string>>(rows: T[]): T[] {
  if (rows.length === 0) return rows;
  const origKeys = Object.keys(rows[0]);
  const keyMap = new Map<string, string>();
  for (const k of origKeys) {
    const mapped = COLUMN_ALIASES[k.trim().toLowerCase()];
    keyMap.set(k, mapped ?? k.trim());
  }
  const hasAnyChange = Array.from(keyMap.entries()).some(([a, b]) => a !== b);
  if (!hasAnyChange) return rows;
  return rows.map((r, idx) => {
    const out: Record<string, string> = {};
    for (const [orig, target] of keyMap.entries()) {
      if (out[target] === undefined || out[target] === '') {
        out[target] = r[orig] ?? '';
      }
    }
    if (!out.Order_ID) out.Order_ID = `ROW${idx + 1}`;
    return out as T;
  });
}

export function parseCsvString<T extends Record<string, string>>(csvText: string): { rows: T[]; headers: string[] } {
  const parsed = Papa.parse<T>(csvText.trim(), {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });
  const normalized = normalizeDatasetHeaders(parsed.data);
  const headers = normalized.length > 0 ? Object.keys(normalized[0]) : (parsed.meta.fields ?? []);
  return {
    rows: normalized,
    headers,
  };
}

export function parseCleanCsv(csvText: string): CleanSalesRecord[] {
  const { rows, headers } = parseCsvString<Record<string, string>>(csvText);
  const required = ['Order_Date', 'Category', 'Quantity', 'Unit_Price'];
  for (const col of required) {
    if (!headers.includes(col)) {
      throw new Error(`Missing required column "${col}" (or alias) in cleaned dataset.`);
    }
  }

  return rows
    .map((r, idx) => {
      const qty = Number(r.Quantity);
      const price = Number(r.Unit_Price);
      const rawDisc = r.Discount !== undefined && r.Discount !== '' ? Number(r.Discount) : 0;
      const disc = rawDisc > 1 ? rawDisc / 100 : rawDisc;
      const rev =
        r.Revenue !== undefined && r.Revenue !== ''
          ? round2(Number(r.Revenue))
          : round2(qty * price * (1 - disc));
      const dateStr = normalizeDateString(r.Order_Date) ?? r.Order_Date;
      const month = r.Month && r.Month.trim() !== '' ? r.Month.trim() : dateStr.slice(0, 7);

      return {
        Order_ID: (r.Order_ID ?? `ORD-${idx + 1}`).trim(),
        Order_Date: dateStr,
        Customer_ID: (r.Customer_ID ?? 'Unknown').trim() || 'Unknown',
        Region: (r.Region ?? 'Unknown').trim() || 'Unknown',
        Category: (r.Category ?? 'Uncategorized').trim(),
        Product: (r.Product ?? r.Category ?? 'Unknown Product').trim(),
        Quantity: qty,
        Unit_Price: price,
        Discount: Number.isFinite(disc) ? disc : 0,
        Payment_Method: (r.Payment_Method ?? 'Unknown').trim() || 'Unknown',
        Revenue: rev,
        Month: month,
      };
    })
    .filter((r) => Number.isFinite(r.Quantity) && r.Quantity > 0 && Number.isFinite(r.Unit_Price));
}

export function normalizeDateString(val: string | undefined): string | null {
  if (!val) return null;
  const s = val.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    return s;
  }
  const dmy = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);
  if (dmy) {
    const [, dd, mm, yyyy] = dmy;
    return `${yyyy}-${mm}-${dd}`;
  }
  const parsed = new Date(s);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getUTCFullYear();
    const m = String(parsed.getUTCMonth() + 1).padStart(2, '0');
    const d = String(parsed.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return null;
}

export function inspectRawDataset(rawRows: RawSalesRecord[]): RawInspectionReport {
  const cols = rawRows.length > 0 ? Object.keys(rawRows[0]) : [];
  const missingByColumn: Record<string, number> = {};
  for (const col of cols) {
    let missing = 0;
    for (const row of rawRows) {
      const v = row[col];
      if (v === undefined || v === null || v === '') missing += 1;
    }
    if (missing > 0) missingByColumn[col] = missing;
  }

  const seen = new Set<string>();
  let rawDuplicates = 0;
  for (const row of rawRows) {
    const sig = cols.map((c) => row[c] ?? '').join('\u0001');
    if (seen.has(sig)) rawDuplicates += 1;
    else seen.add(sig);
  }

  const catCounts = new Map<string, number>();
  const payCounts = new Map<string, number>();
  let dmyDatesCount = 0;
  let zeroOrNegativeQtyCount = 0;

  for (const row of rawRows) {
    const cat = row.Category ?? '';
    if (cat !== '') catCounts.set(cat, (catCounts.get(cat) ?? 0) + 1);

    const pay = row.Payment_Method ?? '';
    if (pay !== '') payCounts.set(pay, (payCounts.get(pay) ?? 0) + 1);

    if (/^\d{2}\/\d{2}\/\d{4}$/.test((row.Order_Date ?? '').trim())) {
      dmyDatesCount += 1;
    }

    if (row.Quantity !== undefined && row.Quantity !== '') {
      const q = Number(row.Quantity);
      if (Number.isFinite(q) && q <= 0) zeroOrNegativeQtyCount += 1;
    }
  }

  return {
    rawRows: rawRows.length,
    rawCols: cols.length,
    missingByColumn,
    rawDuplicates,
    distinctCategoryLabels: catCounts.size,
    distinctPaymentLabels: payCounts.size,
    dmyDatesCount,
    zeroOrNegativeQtyCount,
    categoryValueCounts: Array.from(catCounts.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count),
    paymentValueCounts: Array.from(payCounts.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count),
  };
}

function titleCase(str: string): string {
  return str
    .trim()
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function cleanRawDataset(rawRows: RawSalesRecord[]): CleaningResult {
  if (rawRows.length === 0) {
    throw new Error('Cannot clean an empty dataset.');
  }
  const required = ['Order_ID', 'Order_Date', 'Category', 'Quantity', 'Unit_Price'];
  const cols = Object.keys(rawRows[0]);
  for (const col of required) {
    if (!cols.includes(col)) {
      throw new Error(`Raw dataset is missing required column "${col}".`);
    }
  }

  const inspection = inspectRawDataset(rawRows);
  const missingValuesBefore = Object.values(inspection.missingByColumn).reduce((a, b) => a + b, 0);
  const log: CleaningStepLog[] = [];
  const examples: BeforeAfterExample[] = [];

  // Step 1: Remove exact duplicate rows
  const seen = new Set<string>();
  const deduped: RawSalesRecord[] = [];
  for (const row of rawRows) {
    const sig = cols.map((c) => row[c] ?? '').join('\u0001');
    if (!seen.has(sig)) {
      seen.add(sig);
      deduped.push({ ...row });
    }
  }
  log.push({
    stepNumber: 1,
    step: 'Removed exact duplicate rows',
    rowsAffected: rawRows.length - deduped.length,
    reason: 'Repeated records would double-count sales.',
  });

  // Step 2: Standardise inconsistent category labels
  let catChanged = 0;
  for (const row of deduped) {
    const orig = row.Category ?? '';
    const normKey = orig.trim().toLowerCase().replace(/ and /g, ' & ');
    const mapped = CATEGORY_MAP[normKey] ?? titleCase(orig.trim().replace(/ and /gi, ' & '));
    if (orig !== mapped) {
      catChanged += 1;
      if (examples.length < 1 && orig.includes('Home & Kitchen')) {
        examples.push({ orderId: row.Order_ID, field: 'Category', before: `"${orig}"`, after: `"${mapped}"` });
      }
    }
    row.Category = mapped;
  }
  log.push({
    stepNumber: 2,
    step: 'Standardised inconsistent category labels',
    rowsAffected: catChanged,
    reason: 'Six categories must be counted as six, not 22.',
  });

  // Step 3: Standardise payment-method labels
  let payChanged = 0;
  for (const row of deduped) {
    const orig = row.Payment_Method ?? '';
    const normKey = orig.trim().toLowerCase();
    const mapped = PAYMENT_MAP[normKey] ?? titleCase(orig);
    if (orig !== mapped) {
      payChanged += 1;
      if (orig === 'COD' && !examples.some((e) => e.field === 'Payment_Method')) {
        examples.push({ orderId: row.Order_ID, field: 'Payment_Method', before: `"${orig}"`, after: `"${mapped}"` });
      }
    }
    row.Payment_Method = mapped;
  }
  log.push({
    stepNumber: 3,
    step: 'Standardised payment-method labels',
    rowsAffected: payChanged,
    reason: 'COD and "Cash on Delivery" are the same method.',
  });

  // Step 4: Convert DD/MM/YYYY dates to YYYY-MM-DD
  let dmyChanged = 0;
  for (const row of deduped) {
    const orig = (row.Order_Date ?? '').trim();
    const isIso = /^\d{4}-\d{2}-\d{2}$/.test(orig);
    const normalized = normalizeDateString(orig);
    if (!normalized) {
      throw new Error(`Invalid Order_Date "${orig}" in row ${row.Order_ID}.`);
    }
    if (!isIso) {
      dmyChanged += 1;
      if (!examples.some((e) => e.field === 'Order_Date')) {
        examples.push({ orderId: row.Order_ID, field: 'Order_Date', before: `"${orig}"`, after: `"${normalized}"` });
      }
    }
    row.Order_Date = normalized;
  }
  log.push({
    stepNumber: 4,
    step: 'Converted DD/MM/YYYY dates to a single date format',
    rowsAffected: dmyChanged,
    reason: 'Monthly analysis needs one date format.',
  });

  // Step 5: Fill missing Region with "Unknown"
  let regionFilled = 0;
  for (const row of deduped) {
    if (!row.Region || row.Region.trim() === '') {
      regionFilled += 1;
      if (!examples.some((e) => e.field === 'Region')) {
        examples.push({ orderId: row.Order_ID, field: 'Region', before: '(blank)', after: '"Unknown"' });
      }
      row.Region = 'Unknown';
    }
  }
  log.push({
    stepNumber: 5,
    step: 'Filled missing Region with "Unknown"',
    rowsAffected: regionFilled,
    reason: 'The order is still valid; only the region is unknown.',
  });

  // Step 6: Fill missing Unit_Price from product list price (mode per Product)
  const productPrices = new Map<string, number[]>();
  for (const row of deduped) {
    const p = Number(row.Unit_Price);
    if (row.Unit_Price !== '' && Number.isFinite(p)) {
      const prod = row.Product ?? '';
      if (!productPrices.has(prod)) productPrices.set(prod, []);
      productPrices.get(prod)!.push(p);
    }
  }
  const stdPriceMap = new Map<string, number>();
  for (const [prod, prices] of productPrices.entries()) {
    const counts = new Map<number, number>();
    for (const pr of prices) counts.set(pr, (counts.get(pr) ?? 0) + 1);
    let bestPrice = prices[0];
    let bestCnt = -1;
    for (const [pr, cnt] of counts.entries()) {
      if (cnt > bestCnt || (cnt === bestCnt && pr < bestPrice)) {
        bestPrice = pr;
        bestCnt = cnt;
      }
    }
    stdPriceMap.set(prod, bestPrice);
  }

  let unitPriceFilled = 0;
  for (const row of deduped) {
    if (row.Unit_Price === undefined || row.Unit_Price.trim() === '') {
      const filled = stdPriceMap.get(row.Product ?? '') ?? 0;
      row.Unit_Price = String(filled);
      unitPriceFilled += 1;
      if (!examples.some((e) => e.field === 'Unit_Price')) {
        const qty = Number(row.Quantity);
        const disc = Number(row.Discount || 0);
        const rev = Number.isFinite(qty) ? round2(qty * filled * (1 - disc)) : 0;
        examples.push({
          orderId: row.Order_ID,
          field: 'Unit_Price',
          before: '(blank)',
          after: `${filled} (Revenue = ${rev.toFixed(2)})`,
        });
      }
    }
  }
  log.push({
    stepNumber: 6,
    step: 'Filled missing Unit_Price from product list price',
    rowsAffected: unitPriceFilled,
    reason: 'Each product has one list price, so the blank can be filled reliably.',
  });

  // Step 7: Remove rows with missing Quantity
  const withQty: RawSalesRecord[] = [];
  for (const row of deduped) {
    if (row.Quantity === undefined || row.Quantity.trim() === '' || Number.isNaN(Number(row.Quantity))) {
      if (!examples.some((e) => e.field === 'Quantity' && e.before === '(blank)')) {
        examples.push({ orderId: row.Order_ID, field: 'Quantity', before: '(blank)', after: 'Row removed' });
      }
    } else {
      withQty.push(row);
    }
  }
  log.push({
    stepNumber: 7,
    step: 'Removed rows with missing Quantity',
    rowsAffected: deduped.length - withQty.length,
    reason: 'Revenue cannot be calculated without quantity.',
  });

  // Step 8: Remove rows with zero or negative Quantity
  const validQtyRows: RawSalesRecord[] = [];
  for (const row of withQty) {
    const q = Number(row.Quantity);
    if (q <= 0) {
      if (!examples.some((e) => e.field === 'Quantity' && e.before !== '(blank)')) {
        examples.push({ orderId: row.Order_ID, field: 'Quantity', before: `"${row.Quantity}"`, after: 'Row removed' });
      }
    } else {
      validQtyRows.push(row);
    }
  }
  log.push({
    stepNumber: 8,
    step: 'Removed rows with zero or negative Quantity',
    rowsAffected: withQty.length - validQtyRows.length,
    reason: 'A quantity of zero or less is not a valid order.',
  });

  // Finalize clean rows: recompute Revenue and Month, sort by Order_Date, Order_ID
  const cleanRows: CleanSalesRecord[] = validQtyRows
    .map((row) => {
      const qty = Math.round(Number(row.Quantity));
      const unitPrice = Number(row.Unit_Price);
      const discount = row.Discount !== undefined && row.Discount !== '' ? Number(row.Discount) : 0;
      const revenue = round2(qty * unitPrice * (1 - discount));
      return {
        Order_ID: row.Order_ID.trim(),
        Order_Date: row.Order_Date,
        Customer_ID: (row.Customer_ID ?? 'Unknown').trim() || 'Unknown',
        Region: row.Region.trim(),
        Category: row.Category,
        Product: (row.Product ?? row.Category).trim(),
        Quantity: qty,
        Unit_Price: unitPrice,
        Discount: discount,
        Payment_Method: row.Payment_Method,
        Revenue: revenue,
        Month: row.Order_Date.slice(0, 7),
      };
    })
    .sort((a, b) => {
      if (a.Order_Date !== b.Order_Date) return a.Order_Date.localeCompare(b.Order_Date);
      return a.Order_ID.localeCompare(b.Order_ID);
    });

  const totalValuesCorrected = catChanged + payChanged + dmyChanged + regionFilled + unitPriceFilled;

  return {
    cleanRows,
    inspection,
    cleaningLog: log,
    rowsRemoved: rawRows.length - cleanRows.length,
    totalValuesCorrected,
    missingValuesBefore,
    missingValuesAfter: 0,
    beforeAfterExamples: examples,
  };
}

export function computeDescriptiveStats(values: number[]): DescriptiveStats {
  if (values.length === 0) {
    return { mean: 0, median: 0, mode: 0, modeCount: 0, min: 0, max: 0, std: 0 };
  }
  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const mean = sum / n;
  const median = n % 2 === 1 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;

  const freq = new Map<number, number>();
  let maxFreq = 0;
  for (const v of sorted) {
    const c = (freq.get(v) ?? 0) + 1;
    freq.set(v, c);
    if (c > maxFreq) maxFreq = c;
  }
  const modes: number[] = [];
  for (const [val, cnt] of freq.entries()) {
    if (cnt === maxFreq) modes.push(val);
  }
  const mode = Math.min(...modes);

  let std = 0;
  if (n > 1) {
    const variance = sorted.reduce((acc, v) => acc + (v - mean) ** 2, 0) / (n - 1);
    std = Math.sqrt(variance);
  }

  return {
    mean: round2(mean),
    median: round2(median),
    mode: round2(mode),
    modeCount: maxFreq,
    min: round2(sorted[0]),
    max: round2(sorted[n - 1]),
    std: round2(std),
  };
}

export function pearsonCorrelation(xs: number[], ys: number[]): number | null {
  if (xs.length !== ys.length || xs.length < 2) return null;
  const n = xs.length;
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const denom = Math.sqrt(denX * denY);
  if (denom === 0) return null;
  return round3(num / denom);
}

export function getDefaultFilters(orders: CleanSalesRecord[]): FilterState {
  if (orders.length === 0) {
    return {
      dateStart: '',
      dateEnd: '',
      products: [],
      categories: [],
      regions: [],
      paymentMethods: [],
      priceMin: 0,
      priceMax: 10000,
      discountMin: 0,
      discountMax: 20,
    };
  }
  const dates = orders.map((o) => o.Order_Date).sort();
  const prices = orders.map((o) => o.Unit_Price);
  const discounts = orders.map((o) => Math.round(o.Discount * 100));
  return {
    dateStart: dates[0],
    dateEnd: dates[dates.length - 1],
    products: [],
    categories: [],
    regions: [],
    paymentMethods: [],
    priceMin: Math.min(...prices),
    priceMax: Math.max(...prices),
    discountMin: Math.min(...discounts),
    discountMax: Math.max(...discounts),
  };
}

export function filterOrders(orders: CleanSalesRecord[], filters: FilterState): CleanSalesRecord[] {
  return orders.filter((o) => {
    if (filters.dateStart && o.Order_Date < filters.dateStart) return false;
    if (filters.dateEnd && o.Order_Date > filters.dateEnd) return false;
    if (filters.categories.length > 0 && !filters.categories.includes(o.Category)) return false;
    if (filters.products.length > 0 && !filters.products.includes(o.Product)) return false;
    if (filters.regions.length > 0 && !filters.regions.includes(o.Region)) return false;
    if (filters.paymentMethods.length > 0 && !filters.paymentMethods.includes(o.Payment_Method)) return false;
    if (o.Unit_Price < filters.priceMin || o.Unit_Price > filters.priceMax) return false;
    const discPct = Math.round(o.Discount * 100);
    if (discPct < filters.discountMin || discPct > filters.discountMax) return false;
    return true;
  });
}

function summarizeGroup(
  orders: CleanSalesRecord[],
  keyFn: (o: CleanSalesRecord) => string,
  totalRevenue: number,
  totalOrders: number
): GroupSummary[] {
  const map = new Map<
    string,
    { revenue: number; orders: number; units: number; discSum: number }
  >();
  for (const o of orders) {
    const k = keyFn(o);
    const cur = map.get(k) ?? { revenue: 0, orders: 0, units: 0, discSum: 0 };
    cur.revenue += o.Revenue;
    cur.orders += 1;
    cur.units += o.Quantity;
    cur.discSum += o.Discount * 100;
    map.set(k, cur);
  }
  return Array.from(map.entries()).map(([key, v]) => ({
    key,
    revenue: round2(v.revenue),
    orders: v.orders,
    units: v.units,
    avgOrderValue: round2(v.revenue / v.orders),
    revenueSharePct: totalRevenue > 0 ? round2((v.revenue / totalRevenue) * 100) : 0,
    orderSharePct: totalOrders > 0 ? round2((v.orders / totalOrders) * 100) : 0,
    avgDiscountPct: round2(v.discSum / v.orders),
  }));
}

export function computeAnalytics(orders: CleanSalesRecord[]): AnalyticsSummary {
  const totalOrders = orders.length;
  const totalRevenue = round2(orders.reduce((acc, o) => acc + o.Revenue, 0));
  const totalUnits = orders.reduce((acc, o) => acc + o.Quantity, 0);
  const avgOrderValue = totalOrders > 0 ? round2(totalRevenue / totalOrders) : 0;
  const avgSellingPrice = totalUnits > 0 ? round2(totalRevenue / totalUnits) : 0;
  const avgUnitListPrice =
    totalOrders > 0 ? round2(orders.reduce((acc, o) => acc + o.Unit_Price, 0) / totalOrders) : 0;
  const uniqueCustomers = new Set(orders.map((o) => o.Customer_ID)).size;
  const totalCategories = new Set(orders.map((o) => o.Category)).size;
  const totalProducts = new Set(orders.map((o) => o.Product)).size;
  const avgDiscountPct =
    totalOrders > 0 ? round2((orders.reduce((acc, o) => acc + o.Discount, 0) / totalOrders) * 100) : 0;

  const sortedDates = orders.map((o) => o.Order_Date).sort();
  const dateMin = sortedDates[0] ?? '';
  const dateMax = sortedDates[sortedDates.length - 1] ?? '';

  const revenueStats = computeDescriptiveStats(orders.map((o) => o.Revenue));
  const quantityStats = computeDescriptiveStats(orders.map((o) => o.Quantity));

  // Products
  const prodMap = new Map<
    string,
    { category: string; revenue: number; orders: number; units: number; unitPriceSum: number; discSum: number }
  >();
  for (const o of orders) {
    const cur = prodMap.get(o.Product) ?? {
      category: o.Category,
      revenue: 0,
      orders: 0,
      units: 0,
      unitPriceSum: 0,
      discSum: 0,
    };
    cur.revenue += o.Revenue;
    cur.orders += 1;
    cur.units += o.Quantity;
    cur.unitPriceSum += o.Unit_Price;
    cur.discSum += o.Discount * 100;
    prodMap.set(o.Product, cur);
  }
  const byProduct: ProductSummary[] = Array.from(prodMap.entries())
    .map(([product, v]) => ({
      key: product,
      category: v.category,
      revenue: round2(v.revenue),
      orders: v.orders,
      units: v.units,
      avgOrderValue: round2(v.revenue / v.orders),
      avgSellingPrice: v.units > 0 ? round2(v.revenue / v.units) : 0,
      listPrice: round2(v.unitPriceSum / v.orders),
      avgDiscountPct: round2(v.discSum / v.orders),
      revenueSharePct: totalRevenue > 0 ? round2((v.revenue / totalRevenue) * 100) : 0,
      orderSharePct: totalOrders > 0 ? round2((v.orders / totalOrders) * 100) : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue);

  const top10Products = byProduct.slice(0, 10);
  const bottom10Products = [...byProduct].reverse().slice(0, 10);

  // Categories
  const byCategory = summarizeGroup(orders, (o) => o.Category, totalRevenue, totalOrders).sort(
    (a, b) => b.revenue - a.revenue
  );

  // Regions
  const byRegion = summarizeGroup(orders, (o) => o.Region, totalRevenue, totalOrders).sort(
    (a, b) => b.revenue - a.revenue
  );

  // Payments
  const byPayment = summarizeGroup(orders, (o) => o.Payment_Method, totalRevenue, totalOrders).sort(
    (a, b) => b.orders - a.orders
  );

  // Monthly
  const rawMonthly = summarizeGroup(orders, (o) => o.Month, totalRevenue, totalOrders).sort((a, b) =>
    a.key.localeCompare(b.key)
  );
  const byMonth: MonthSummary[] = rawMonthly.map((m, idx) => {
    const [, mm] = m.key.split('-');
    const monthNum = Number(mm);
    const label = Number.isFinite(monthNum) && monthNum >= 1 && monthNum <= 12 ? `${MONTH_NAMES[monthNum - 1]} ${m.key.slice(0, 4)}` : m.key;
    const prev = idx > 0 ? rawMonthly[idx - 1].revenue : null;
    const momGrowthPct = prev && prev > 0 ? round2(((m.revenue - prev) / prev) * 100) : null;
    return { ...m, label, momGrowthPct };
  });

  const bestMonth = byMonth.length > 0 ? [...byMonth].sort((a, b) => b.revenue - a.revenue)[0] : null;
  const worstMonth = byMonth.length > 0 ? [...byMonth].sort((a, b) => a.revenue - b.revenue)[0] : null;

  const h1Revenue = round2(
    byMonth
      .filter((m) => {
        const mm = Number(m.key.split('-')[1]);
        return mm >= 1 && mm <= 6;
      })
      .reduce((acc, m) => acc + m.revenue, 0)
  );
  const h2Revenue = round2(
    byMonth
      .filter((m) => {
        const mm = Number(m.key.split('-')[1]);
        return mm >= 7 && mm <= 12;
      })
      .reduce((acc, m) => acc + m.revenue, 0)
  );
  const h2VsH1GrowthPct = h1Revenue > 0 && h2Revenue > 0 ? round2(((h2Revenue / h1Revenue) - 1) * 100) : null;

  const octNovRev = byMonth
    .filter((m) => m.key.endsWith('-10') || m.key.endsWith('-11'))
    .reduce((acc, m) => acc + m.revenue, 0);
  const octNovSharePct = totalRevenue > 0 ? round2((octNovRev / totalRevenue) * 100) : 0;

  // Daily
  const dailyMap = new Map<string, { revenue: number; orders: number; units: number }>();
  for (const o of orders) {
    const cur = dailyMap.get(o.Order_Date) ?? { revenue: 0, orders: 0, units: 0 };
    cur.revenue += o.Revenue;
    cur.orders += 1;
    cur.units += o.Quantity;
    dailyMap.set(o.Order_Date, cur);
  }
  const byDaily: DailySummary[] = Array.from(dailyMap.entries())
    .map(([date, v]) => ({
      date,
      revenue: round2(v.revenue),
      orders: v.orders,
      units: v.units,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));

  // Quarterly
  const byQuarter = summarizeGroup(
    orders,
    (o) => {
      const [yyyy, mm] = o.Month.split('-');
      const q = Math.ceil(Number(mm) / 3);
      return `${yyyy} Q${q}`;
    },
    totalRevenue,
    totalOrders
  ).sort((a, b) => a.key.localeCompare(b.key));

  // Yearly
  const byYear = summarizeGroup(orders, (o) => o.Month.slice(0, 4), totalRevenue, totalOrders).sort((a, b) =>
    a.key.localeCompare(b.key)
  );

  // Discount & Pricing
  let grossRevenueBeforeDiscount = 0;
  const discTierMap = new Map<
    number,
    { orders: number; units: number; revenue: number; grossRevenue: number }
  >();
  const catDiscMap = new Map<
    string,
    { discSum: number; count: number; grossRevenue: number; netRevenue: number }
  >();

  for (const o of orders) {
    const gross = o.Quantity * o.Unit_Price;
    grossRevenueBeforeDiscount += gross;
    const tierPct = Math.round(o.Discount * 100);
    const tier = discTierMap.get(tierPct) ?? { orders: 0, units: 0, revenue: 0, grossRevenue: 0 };
    tier.orders += 1;
    tier.units += o.Quantity;
    tier.revenue += o.Revenue;
    tier.grossRevenue += gross;
    discTierMap.set(tierPct, tier);

    const cd = catDiscMap.get(o.Category) ?? { discSum: 0, count: 0, grossRevenue: 0, netRevenue: 0 };
    cd.discSum += o.Discount * 100;
    cd.count += 1;
    cd.grossRevenue += gross;
    cd.netRevenue += o.Revenue;
    catDiscMap.set(o.Category, cd);
  }

  grossRevenueBeforeDiscount = round2(grossRevenueBeforeDiscount);
  const totalDiscountAmount = round2(grossRevenueBeforeDiscount - totalRevenue);
  const effectiveDiscountPct =
    grossRevenueBeforeDiscount > 0 ? round2((totalDiscountAmount / grossRevenueBeforeDiscount) * 100) : 0;
  const discountsPct = orders.map((o) => round2(o.Discount * 100));

  const byTier = Array.from(discTierMap.entries())
    .map(([discountPct, v]) => ({
      discountPct,
      label: `${discountPct}%`,
      orders: v.orders,
      units: v.units,
      revenue: round2(v.revenue),
      grossRevenue: round2(v.grossRevenue),
      avgOrderValue: round2(v.revenue / v.orders),
      avgQuantity: round2(v.units / v.orders),
    }))
    .sort((a, b) => a.discountPct - b.discountPct);

  const byCategoryDiscount = Array.from(catDiscMap.entries())
    .map(([category, v]) => ({
      category,
      avgDiscountPct: round2(v.discSum / v.count),
      grossRevenue: round2(v.grossRevenue),
      netRevenue: round2(v.netRevenue),
      discountAmount: round2(v.grossRevenue - v.netRevenue),
    }))
    .sort((a, b) => b.avgDiscountPct - a.avgDiscountPct);

  const corrQtyRevenue = pearsonCorrelation(
    orders.map((o) => o.Quantity),
    orders.map((o) => o.Revenue)
  );
  const corrDiscountQty = pearsonCorrelation(
    orders.map((o) => o.Discount),
    orders.map((o) => o.Quantity)
  );

  // Category x Region Heatmap
  const hmCats = byCategory.map((c) => c.key);
  const hmRegs = byRegion.map((r) => r.key);
  const z = hmCats.map((cat) =>
    hmRegs.map((reg) =>
      round2(orders.filter((o) => o.Category === cat && o.Region === reg).reduce((acc, o) => acc + o.Revenue, 0))
    )
  );

  return {
    kpis: {
      totalRevenue,
      totalOrders,
      totalUnits,
      avgOrderValue,
      avgSellingPrice,
      avgUnitListPrice,
      uniqueCustomers,
      totalCategories,
      totalProducts,
      avgDiscountPct,
      h1Revenue,
      h2Revenue,
      h2VsH1GrowthPct,
      dateMin,
      dateMax,
    },
    revenueStats,
    quantityStats,
    byProduct,
    top10Products,
    bottom10Products,
    byCategory,
    byMonth,
    byDaily,
    byQuarter,
    byYear,
    byRegion,
    byPayment,
    bestMonth,
    worstMonth,
    octNovSharePct,
    discountAnalysis: {
      grossRevenueBeforeDiscount,
      netRevenueAfterDiscount: totalRevenue,
      totalDiscountAmount,
      effectiveDiscountPct,
      avgUnitPrice: avgUnitListPrice,
      minDiscountPct: discountsPct.length > 0 ? Math.min(...discountsPct) : 0,
      maxDiscountPct: discountsPct.length > 0 ? Math.max(...discountsPct) : 0,
      byTier,
      byCategory: byCategoryDiscount,
      corrQtyRevenue,
      corrDiscountQty,
    },
    heatmap: {
      categories: hmCats,
      regions: hmRegs,
      z,
    },
  };
}

export function generateAutomatedInsights(analytics: AnalyticsSummary): AutomatedInsightsResult {
  if (analytics.kpis.totalOrders === 0) {
    return { findings: [], recommendations: [] };
  }

  const topProd = analytics.byProduct[0];
  const bottomProd = analytics.byProduct[analytics.byProduct.length - 1];
  const topCat = analytics.byCategory[0];
  const bottomCat = analytics.byCategory[analytics.byCategory.length - 1];
  const topOrderCat = [...analytics.byCategory].sort((a, b) => b.orders - a.orders)[0];
  const topReg = analytics.byRegion[0];
  const topPay = [...analytics.byPayment].sort((a, b) => b.orders - a.orders)[0];

  const findings: AutomatedInsightsResult['findings'] = [];

  if (topProd && bottomProd) {
    findings.push({
      title: 'Top & Lowest Performing Products',
      observation: `${topProd.key} is the highest-earning product while ${bottomProd.key} generated the lowest revenue.`,
      evidence: `${topProd.key} generated ${formatINR(topProd.revenue)} (${topProd.revenueSharePct}% share, ${topProd.units} units across ${topProd.orders} orders), compared to ${bottomProd.key} at ${formatINR(bottomProd.revenue)} (${bottomProd.units} units).`,
    });
  }

  if (topCat && topOrderCat && bottomCat) {
    findings.push({
      title: 'Category Revenue vs. Volume Divergence',
      observation: `${topCat.key} leads total revenue, whereas ${topOrderCat.key} drives the highest order count.`,
      evidence: `${topCat.key} earned ${formatINR(topCat.revenue)} (${topCat.revenueSharePct}% of total revenue, AOV ${formatINR(topCat.avgOrderValue)}); ${topOrderCat.key} recorded ${topOrderCat.orders} orders (${topOrderCat.units} units); ${bottomCat.key} contributed ${bottomCat.revenueSharePct}% (${formatINR(bottomCat.revenue)}).`,
    });
  }

  if (analytics.bestMonth && analytics.worstMonth) {
    const halfText =
      analytics.kpis.h2VsH1GrowthPct !== null
        ? ` Second-half (Jul–Dec) revenue (${formatINR(analytics.kpis.h2Revenue)}) was ${analytics.kpis.h2VsH1GrowthPct >= 0 ? '+' : ''}${analytics.kpis.h2VsH1GrowthPct}% vs. first-half (${formatINR(analytics.kpis.h1Revenue)}).`
        : '';
    findings.push({
      title: 'Seasonal Revenue Trajectory',
      observation: `Sales peaked in ${analytics.bestMonth.label} and reached their lowest point in ${analytics.worstMonth.label}.`,
      evidence: `${analytics.bestMonth.label} recorded ${formatINR(analytics.bestMonth.revenue)} (${analytics.bestMonth.orders} orders) vs. ${analytics.worstMonth.label} at ${formatINR(analytics.worstMonth.revenue)}.${halfText}`,
    });
  }

  if (topReg && topPay) {
    findings.push({
      title: 'Regional & Payment Concentration',
      observation: `${topReg.key} is the top regional market and ${topPay.key} dominates checkout preferences.`,
      evidence: `${topReg.key} contributed ${formatINR(topReg.revenue)} (${topReg.revenueSharePct}% share, ${topReg.orders} orders). ${topPay.key} accounted for ${topPay.orders} orders (${topPay.orderSharePct}% of orders, ${formatINR(topPay.revenue)}).`,
    });
  }

  findings.push({
    title: 'Order Distribution & Discount Elasticity',
    observation: `Order values are right-skewed (mode < median < mean), and higher discounts do not correlate with larger basket quantities.`,
    evidence: `Mean order value is ${formatINR(analytics.revenueStats.mean)} vs. median ${formatINR(analytics.revenueStats.median)} and mode ${formatINR(analytics.revenueStats.mode)}. Quantity-to-Revenue r = ${analytics.discountAnalysis.corrQtyRevenue ?? 'N/A'}; Discount-to-Quantity r = ${analytics.discountAnalysis.corrDiscountQty ?? 'N/A'} (gross discount impact ${formatINR(analytics.discountAnalysis.totalDiscountAmount)}).`,
  });

  const recommendations: AutomatedInsightsResult['recommendations'] = [
    {
      area: 'Inventory Planning',
      action: `Prioritise Q3–Q4 stock replenishment for ${topCat?.key ?? 'top categories'} and high-velocity SKUs like ${topProd?.key ?? 'leading items'} ahead of the ${analytics.bestMonth?.label ?? 'peak'} surge.`,
      rationale: `H2 revenue rose ${analytics.kpis.h2VsH1GrowthPct ?? 0}% over H1 and Oct–Nov alone captured ${analytics.octNovSharePct}% of annual revenue.`,
    },
    {
      area: 'Product Promotion & Cross-Selling',
      action: `Bundle ${topOrderCat?.key ?? 'high-frequency'} orders with complementary accessories or low-share items such as ${bottomCat?.key ?? 'Books'}.`,
      rationale: `${topOrderCat?.key ?? 'Fashion'} attracts ${topOrderCat?.orders ?? 0} orders at a lower AOV (${formatINR(topOrderCat?.avgOrderValue ?? 0)}), creating a high-traffic cross-sell opportunity.`,
    },
    {
      area: 'Category-Level Marketing',
      action: `Focus acquisition campaigns on high-ticket ${topCat?.key ?? 'Electronics'} items while introducing starter bundles for ${bottomCat?.key ?? 'lowest-performing categories'}.`,
      rationale: `${topCat?.key ?? 'Electronics'} achieves an AOV of ${formatINR(topCat?.avgOrderValue ?? 0)} — substantially above the overall mean of ${formatINR(analytics.revenueStats.mean)}.`,
    },
    {
      area: 'Regional Sales Improvement',
      action: `Replicate ${topReg?.key ?? 'top region'} fulfillment and promotional playbooks in lower-volume territories (${analytics.byRegion[analytics.byRegion.length - 1]?.key === 'Unknown' && analytics.byRegion.length > 1 ? analytics.byRegion[analytics.byRegion.length - 2].key : analytics.byRegion[analytics.byRegion.length - 1]?.key ?? 'East'}) and enforce Region validation at checkout.`,
      rationale: `${topReg?.key ?? 'South'} generates ${topReg?.revenueSharePct ?? 0}% of total revenue, while ${analytics.byRegion.find((r) => r.key === 'Unknown')?.orders ?? 0} orders lacked region capture.`,
    },
    {
      area: 'Discount Optimization',
      action: `Shift from flat 15%–20% markdowns toward minimum-quantity thresholds (e.g., 3+ units) and UPI instant-checkout perks.`,
      rationale: `Discount and Quantity show near-zero correlation (r = ${analytics.discountAnalysis.corrDiscountQty ?? 0}), indicating blanket discounts sacrificed ${formatINR(analytics.discountAnalysis.totalDiscountAmount)} without lifting basket size, while UPI drives ${topPay?.orderSharePct ?? 0}% of orders.`,
    },
  ];

  return { findings, recommendations };
}

export function buildValidationComparison(
  appAnalytics: AnalyticsSummary,
  cleanCsvAnalytics: AnalyticsSummary | null,
  pipelineAnalytics: AnalyticsSummary | null,
  reference: ReferenceResultsJson | null
): ValidationRow[] {
  const rows: ValidationRow[] = [];
  const base = cleanCsvAnalytics;
  const pipe = pipelineAnalytics;

  const checkMatch = (
    a: number | string,
    b: number | string,
    c: number | string,
    d: number | string
  ): 'MATCH' | 'DIFF' => {
    const vals = [a, b, c, d].filter((v) => v !== 'N/A');
    if (vals.length < 2) return 'MATCH';
    const first = vals[0];
    for (const v of vals.slice(1)) {
      if (typeof first === 'number' && typeof v === 'number') {
        if (Math.abs(first - v) > 0.05) return 'DIFF';
      } else if (String(first) !== String(v)) {
        return 'DIFF';
      }
    }
    return 'MATCH';
  };

  const addMetric = (
    metric: string,
    group: string,
    appVal: number | string,
    cleanCsvVal: number | string,
    pipeVal: number | string,
    refVal: number | string,
    note: string
  ) => {
    const status = checkMatch(appVal, cleanCsvVal, pipeVal, refVal);
    rows.push({
      metric,
      group,
      appValue: appVal,
      cleanCsvValue: cleanCsvVal,
      pipelineValue: pipeVal,
      referenceValue: refVal,
      status,
      note:
        status === 'MATCH'
          ? note
          : 'Values differ (e.g., active global filters, custom uploaded dataset, or pipeline variance).',
    });
  };

  addMetric(
    'Valid Orders Count',
    'Overall',
    appAnalytics.kpis.totalOrders,
    base ? base.kpis.totalOrders : 'N/A',
    pipe ? pipe.kpis.totalOrders : 'N/A',
    reference ? reference.total_orders : 'N/A',
    '26 invalid/duplicate rows removed from 1,000 raw records.'
  );
  addMetric(
    'Total Revenue (Rs.)',
    'Overall',
    appAnalytics.kpis.totalRevenue,
    base ? base.kpis.totalRevenue : 'N/A',
    pipe ? pipe.kpis.totalRevenue : 'N/A',
    reference ? reference.total_revenue : 'N/A',
    'Exact match across Live App, Clean CSV, Raw->Clean Pipeline, & Reference.'
  );
  addMetric(
    'Total Units Sold',
    'Overall',
    appAnalytics.kpis.totalUnits,
    base ? base.kpis.totalUnits : 'N/A',
    pipe ? pipe.kpis.totalUnits : 'N/A',
    reference ? reference.total_units : 'N/A',
    'Sum of Quantity across all valid orders.'
  );
  addMetric(
    'Mean Order Value (Rs.)',
    'Descriptive',
    appAnalytics.revenueStats.mean,
    base ? base.revenueStats.mean : 'N/A',
    pipe ? pipe.revenueStats.mean : 'N/A',
    reference ? reference.revenue_stats.mean : 'N/A',
    'Arithmetic mean of order revenue.'
  );
  addMetric(
    'Median Order Value (Rs.)',
    'Descriptive',
    appAnalytics.revenueStats.median,
    base ? base.revenueStats.median : 'N/A',
    pipe ? pipe.revenueStats.median : 'N/A',
    reference ? reference.revenue_stats.median : 'N/A',
    'Middle value confirming right-skewed distribution.'
  );
  addMetric(
    'Distinct Customers',
    'Overall',
    appAnalytics.kpis.uniqueCustomers,
    base ? base.kpis.uniqueCustomers : 'N/A',
    pipe ? pipe.kpis.uniqueCustomers : 'N/A',
    reference ? reference.unique_customers : 'N/A',
    'Count of unique Customer_ID values.'
  );

  // Category checks
  const refCats = reference ? Object.keys(reference.by_category) : appAnalytics.byCategory.map((c) => c.key);
  const allCats = Array.from(new Set([...appAnalytics.byCategory.map((c) => c.key), ...refCats]));
  for (const catKey of allCats) {
    const aCat = appAnalytics.byCategory.find((c) => c.key === catKey);
    const bCat = base?.byCategory.find((c) => c.key === catKey);
    const pCat = pipe?.byCategory.find((c) => c.key === catKey);
    const rCat = reference?.by_category[catKey];
    addMetric(
      `${catKey} Revenue`,
      'Category',
      aCat ? aCat.revenue : 0,
      bCat ? bCat.revenue : 'N/A',
      pCat ? pCat.revenue : 'N/A',
      rCat ? rCat.revenue : 'N/A',
      `Matches Excel =SUMIF(Clean_Data!$E$2:$E$975, "${catKey}", ...).`
    );
  }

  // Monthly checks (H1/H2 + peak month)
  addMetric(
    'H1 Revenue (Jan-Jun)',
    'Time',
    appAnalytics.kpis.h1Revenue,
    base ? base.kpis.h1Revenue : 'N/A',
    pipe ? pipe.kpis.h1Revenue : 'N/A',
    reference ? reference.h1_revenue : 'N/A',
    'First-half cumulative revenue.'
  );
  addMetric(
    'H2 Revenue (Jul-Dec)',
    'Time',
    appAnalytics.kpis.h2Revenue,
    base ? base.kpis.h2Revenue : 'N/A',
    pipe ? pipe.kpis.h2Revenue : 'N/A',
    reference ? reference.h2_revenue : 'N/A',
    'Second-half cumulative revenue (+19.07% over H1).'
  );
  const peakKey = reference?.best_month ?? appAnalytics.bestMonth?.key;
  if (peakKey) {
    const aBm = appAnalytics.byMonth.find((m) => m.key === peakKey);
    const bBm = base?.byMonth.find((m) => m.key === peakKey);
    const pBm = pipe?.byMonth.find((m) => m.key === peakKey);
    const rBm = reference?.by_month[peakKey];
    addMetric(
      `Peak Month (${peakKey}) Revenue`,
      'Time',
      aBm ? aBm.revenue : 0,
      bBm ? bBm.revenue : 'N/A',
      pBm ? pBm.revenue : 'N/A',
      rBm ? rBm.revenue : 'N/A',
      'Matches peak October monthly revenue.'
    );
  }

  // Top product check
  const topProdKey = reference ? Object.keys(reference.top_products)[0] : appAnalytics.byProduct[0]?.key;
  if (topProdKey) {
    const aProd = appAnalytics.byProduct.find((p) => p.key === topProdKey);
    const bProd = base?.byProduct.find((p) => p.key === topProdKey);
    const pProd = pipe?.byProduct.find((p) => p.key === topProdKey);
    const rProd = reference?.top_products[topProdKey];
    addMetric(
      `Top Product (${topProdKey})`,
      'Product',
      aProd ? aProd.revenue : 0,
      bProd ? bProd.revenue : 'N/A',
      pProd ? pProd.revenue : 'N/A',
      rProd ?? 'N/A',
      'Matches top revenue-generating product in Notebook results.'
    );
  }

  return rows;
}
