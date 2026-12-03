export interface RawSalesRecord {
  Order_ID: string;
  Order_Date: string;
  Customer_ID: string;
  Region: string;
  Category: string;
  Product: string;
  Quantity: string;
  Unit_Price: string;
  Discount: string;
  Payment_Method: string;
  Revenue: string;
  [key: string]: string;
}

export interface CleanSalesRecord {
  Order_ID: string;
  Order_Date: string;
  Customer_ID: string;
  Region: string;
  Category: string;
  Product: string;
  Quantity: number;
  Unit_Price: number;
  Discount: number;
  Payment_Method: string;
  Revenue: number;
  Month: string;
}

export interface CleaningStepLog {
  stepNumber: number;
  step: string;
  rowsAffected: number;
  reason: string;
}

export interface BeforeAfterExample {
  orderId: string;
  field: string;
  before: string;
  after: string;
}

export interface RawInspectionReport {
  rawRows: number;
  rawCols: number;
  missingByColumn: Record<string, number>;
  rawDuplicates: number;
  distinctCategoryLabels: number;
  distinctPaymentLabels: number;
  dmyDatesCount: number;
  zeroOrNegativeQtyCount: number;
  categoryValueCounts: Array<{ label: string; count: number }>;
  paymentValueCounts: Array<{ label: string; count: number }>;
}

export interface CleaningResult {
  cleanRows: CleanSalesRecord[];
  inspection: RawInspectionReport;
  cleaningLog: CleaningStepLog[];
  rowsRemoved: number;
  totalValuesCorrected: number;
  missingValuesBefore: number;
  missingValuesAfter: number;
  beforeAfterExamples: BeforeAfterExample[];
}

export interface DescriptiveStats {
  mean: number;
  median: number;
  mode: number;
  modeCount: number;
  min: number;
  max: number;
  std: number;
}

export interface GroupSummary {
  key: string;
  revenue: number;
  orders: number;
  units: number;
  avgOrderValue: number;
  revenueSharePct: number;
  orderSharePct: number;
  avgDiscountPct?: number;
}

export interface ProductSummary extends GroupSummary {
  category: string;
  avgSellingPrice: number;
  listPrice: number;
}

export interface MonthSummary extends GroupSummary {
  label: string;
  momGrowthPct: number | null;
}

export interface DailySummary {
  date: string;
  revenue: number;
  orders: number;
  units: number;
}

export interface DiscountTierSummary {
  discountPct: number;
  label: string;
  orders: number;
  units: number;
  revenue: number;
  grossRevenue: number;
  avgOrderValue: number;
  avgQuantity: number;
}

export interface FilterState {
  dateStart: string;
  dateEnd: string;
  products: string[];
  categories: string[];
  regions: string[];
  paymentMethods: string[];
  priceMin: number;
  priceMax: number;
  discountMin: number;
  discountMax: number;
}

export interface AnalyticsSummary {
  kpis: {
    totalRevenue: number;
    totalOrders: number;
    totalUnits: number;
    avgOrderValue: number;
    avgSellingPrice: number;
    avgUnitListPrice: number;
    uniqueCustomers: number;
    totalCategories: number;
    totalProducts: number;
    avgDiscountPct: number;
    h1Revenue: number;
    h2Revenue: number;
    h2VsH1GrowthPct: number | null;
    dateMin: string;
    dateMax: string;
  };
  revenueStats: DescriptiveStats;
  quantityStats: DescriptiveStats;
  byProduct: ProductSummary[];
  top10Products: ProductSummary[];
  bottom10Products: ProductSummary[];
  byCategory: GroupSummary[];
  byMonth: MonthSummary[];
  byDaily: DailySummary[];
  byQuarter: GroupSummary[];
  byYear: GroupSummary[];
  byRegion: GroupSummary[];
  byPayment: GroupSummary[];
  bestMonth: MonthSummary | null;
  worstMonth: MonthSummary | null;
  octNovSharePct: number;
  discountAnalysis: {
    grossRevenueBeforeDiscount: number;
    netRevenueAfterDiscount: number;
    totalDiscountAmount: number;
    effectiveDiscountPct: number;
    avgUnitPrice: number;
    minDiscountPct: number;
    maxDiscountPct: number;
    byTier: DiscountTierSummary[];
    byCategory: Array<{ category: string; avgDiscountPct: number; grossRevenue: number; netRevenue: number; discountAmount: number }>;
    corrQtyRevenue: number | null;
    corrDiscountQty: number | null;
  };
  heatmap: {
    categories: string[];
    regions: string[];
    z: number[][];
  };
}

export interface ValidationRow {
  metric: string;
  group: string;
  appValue: number | string;
  cleanCsvValue: number | string;
  pipelineValue: number | string;
  referenceValue: number | string;
  status: 'MATCH' | 'DIFF';
  note: string;
}

export interface AutomatedInsightsResult {
  findings: Array<{ title: string; observation: string; evidence: string }>;
  recommendations: Array<{ area: string; action: string; rationale: string }>;
}

export interface ReferenceResultsJson {
  raw_rows: number;
  raw_cols: number;
  missing_by_column: Record<string, number>;
  raw_duplicates: number;
  raw_category_labels: number;
  raw_payment_labels: number;
  cleaning_log: Array<{ step: string; rows_affected: number }>;
  clean_rows: number;
  rows_removed: number;
  revenue_stats: { mean: number; median: number; mode: number; mode_count: number; min: number; max: number; std: number };
  quantity_stats: { mean: number; median: number; mode: number; mode_count: number; min: number; max: number; std: number };
  total_revenue: number;
  total_orders: number;
  total_units: number;
  unique_customers: number;
  avg_discount_pct: number;
  date_min: string;
  date_max: string;
  by_category: Record<string, { revenue: number; orders: number; units: number; avg_order: number; revenue_share_pct: number }>;
  by_region: Record<string, { revenue: number; orders: number; units: number; avg_order: number; revenue_share_pct: number }>;
  by_payment: Record<string, { revenue: number; orders: number; units: number; avg_order: number; revenue_share_pct: number }>;
  by_month: Record<string, { revenue: number; orders: number; units: number; avg_order: number; revenue_share_pct: number }>;
  best_month: string;
  worst_month: string;
  top_category: string;
  bottom_category: string;
  top_category_by_orders: string;
  top_avg_order_category: string;
  top_region: string;
  top_payment_by_orders: string;
  h1_revenue: number;
  h2_revenue: number;
  h2_vs_h1_growth_pct: number;
  oct_nov_share_pct: number;
  top_products: Record<string, number>;
  corr_qty_revenue: number;
  corr_discount_qty: number;
}

export interface UploadedFileMetadata {
  id: string;
  name: string;
  category: 'raw_csv' | 'clean_csv' | 'excel' | 'notebook' | 'report_pdf' | 'image';
  sizeBytes: number;
  uploadedAt: string;
  status: 'Active' | 'Validated' | 'Reference';
  rowCount?: number;
  colCount?: number;
  previewUrl?: string;
}

export interface SourceCodeOperation {
  stage: string;
  operation: string;
  evidence: string;
  cellOrLine: string;
  alignmentStatus: 'Verified in Data' | 'Code Logic' | 'Not Triggered';
}

export interface SourceCodeAnalysis {
  fileName: string;
  fileType: string;
  sizeBytes: number;
  totalLines: number;
  codeCells: number;
  markdownCells: number;
  libraries: string[];
  referencedColumns: string[];
  headings: string[];
  operations: SourceCodeOperation[];
  narrativeSummary: string[];
  rawSnippet: string;
}

