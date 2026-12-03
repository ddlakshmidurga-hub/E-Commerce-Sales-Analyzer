import ExcelJS from 'exceljs';
import Papa from 'papaparse';
import type {
  AnalyticsSummary,
  CleaningStepLog,
  CleanSalesRecord,
  RawSalesRecord,
} from '../types/analytics.ts';
import { computeAnalytics, generateAutomatedInsights } from './analyticsEngine.ts';

const NAVY_FILL: ExcelJS.FillPattern = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FF1F4E79' },
};

const LIGHT_HEADER_FILL: ExcelJS.FillPattern = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFE9EFF7' },
};

const ALT_ROW_FILL: ExcelJS.FillPattern = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFF8FAFC' },
};

const BORDER_THIN: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FFD6DEE8' } },
  left: { style: 'thin', color: { argb: 'FFD6DEE8' } },
  bottom: { style: 'thin', color: { argb: 'FFD6DEE8' } },
  right: { style: 'thin', color: { argb: 'FFD6DEE8' } },
};

function styleHeaderRow(row: ExcelJS.Row, fill = NAVY_FILL, whiteText = true) {
  row.height = 24;
  row.eachCell((cell) => {
    cell.fill = fill;
    cell.font = {
      name: 'Calibri',
      size: 11,
      bold: true,
      color: { argb: whiteText ? 'FFFFFFFF' : 'FF0F2942' },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = BORDER_THIN;
  });
}

function autoWidth(sheet: ExcelJS.Worksheet, minWidth = 12, maxWidth = 38) {
  sheet.columns.forEach((col) => {
    let maxLen = minWidth;
    col.eachCell?.({ includeEmpty: false }, (cell) => {
      const val = cell.value;
      const text =
        val && typeof val === 'object' && 'result' in val
          ? String(val.result ?? '')
          : val && typeof val === 'object' && 'formula' in val
            ? '123456789012'
            : String(val ?? '');
      if (text.length + 3 > maxLen) {
        maxLen = text.length + 3;
      }
    });
    col.width = Math.min(maxLen, maxWidth);
  });
}

export function cleanRecordsToCsv(rows: CleanSalesRecord[]): string {
  return Papa.unparse(rows, {
    columns: [
      'Order_ID',
      'Order_Date',
      'Customer_ID',
      'Region',
      'Category',
      'Product',
      'Quantity',
      'Unit_Price',
      'Discount',
      'Payment_Method',
      'Revenue',
      'Month',
    ],
  });
}

export function objectsToCsv(rows: Array<Record<string, string | number | null>>): string {
  return Papa.unparse(rows);
}

export async function buildCompleteExcelWorkbook(params: {
  rawRows: RawSalesRecord[];
  cleanRows: CleanSalesRecord[];
  cleaningLog: CleaningStepLog[];
  analytics?: AnalyticsSummary;
}): Promise<Uint8Array> {
  const { rawRows, cleanRows, cleaningLog } = params;
  const analytics = params.analytics ?? computeAnalytics(cleanRows);
  const insights = generateAutomatedInsights(analytics);
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'E-Commerce Sales Performance Analytics Dashboard';
  workbook.created = new Date();
  workbook.calcProperties.fullCalcOnLoad = true;

  // 1. About Sheet
  const aboutSheet = workbook.addWorksheet('About');
  aboutSheet.views = [{ showGridLines: true }];
  aboutSheet.mergeCells('A1:D1');
  const titleCell = aboutSheet.getCell('A1');
  titleCell.value = 'E-Commerce Sales Performance Analysis — Workbook';
  titleCell.font = { name: 'Calibri', size: 15, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = NAVY_FILL;
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  aboutSheet.getRow(1).height = 32;

  const aboutRows: Array<[string, string | number]> = [
    ['Application Title', 'E-Commerce Sales Performance Analytics Dashboard'],
    ['Subtitle', 'Transforming raw sales data into actionable business insights.'],
    ['Organisation', 'Averixis Solutions Pvt. Ltd.'],
    ['Author / Intern', 'Dondapati Lakshmi Durga (Reg. No. 11523050316)'],
    ['Raw Records Count', rawRows.length],
    ['Clean Records Count', cleanRows.length],
    ['Date Range', `${analytics.kpis.dateMin} to ${analytics.kpis.dateMax}`],
    ['Total Net Revenue (Rs.)', analytics.kpis.totalRevenue],
    ['Total Valid Orders', analytics.kpis.totalOrders],
    ['Total Units Sold', analytics.kpis.totalUnits],
  ];
  aboutRows.forEach(([k, v], i) => {
    const r = aboutSheet.getRow(i + 3);
    r.getCell(1).value = k;
    r.getCell(1).font = { bold: true, color: { argb: 'FF0F2942' } };
    r.getCell(2).value = v;
    r.getCell(1).border = BORDER_THIN;
    r.getCell(2).border = BORDER_THIN;
    if (typeof v === 'number') {
      r.getCell(2).numFmt = k.includes('Revenue') ? '#,##0.00' : '#,##0';
    }
  });
  autoWidth(aboutSheet, 18, 52);

  // 2. Raw_Data Sheet
  const rawSheet = workbook.addWorksheet('Raw_Data');
  const rawCols =
    rawRows.length > 0
      ? Object.keys(rawRows[0])
      : [
          'Order_ID',
          'Order_Date',
          'Customer_ID',
          'Region',
          'Category',
          'Product',
          'Quantity',
          'Unit_Price',
          'Discount',
          'Payment_Method',
          'Revenue',
        ];
  rawSheet.addRow(rawCols);
  styleHeaderRow(rawSheet.getRow(1));
  rawRows.forEach((rec) => {
    rawSheet.addRow(rawCols.map((c) => rec[c] ?? ''));
  });
  rawSheet.views = [{ state: 'frozen', ySplit: 1 }];
  autoWidth(rawSheet, 12, 28);

  // 3. Clean_Data Sheet
  const cleanSheet = workbook.addWorksheet('Clean_Data');
  const cleanHeaders = [
    'Order_ID',
    'Order_Date',
    'Customer_ID',
    'Region',
    'Category',
    'Product',
    'Quantity',
    'Unit_Price',
    'Discount',
    'Payment_Method',
    'Revenue',
    'Month',
  ];
  cleanSheet.addRow(cleanHeaders);
  styleHeaderRow(cleanSheet.getRow(1));
  cleanRows.forEach((rec, idx) => {
    const row = cleanSheet.addRow([
      rec.Order_ID,
      rec.Order_Date,
      rec.Customer_ID,
      rec.Region,
      rec.Category,
      rec.Product,
      rec.Quantity,
      rec.Unit_Price,
      rec.Discount,
      rec.Payment_Method,
      rec.Revenue,
      rec.Month,
    ]);
    row.getCell(7).numFmt = '#,##0';
    row.getCell(8).numFmt = '#,##0.00';
    row.getCell(9).numFmt = '0.0%';
    row.getCell(11).numFmt = '#,##0.00';
    if (idx % 2 === 1) {
      row.eachCell((c) => {
        c.fill = ALT_ROW_FILL;
      });
    }
  });
  cleanSheet.views = [{ state: 'frozen', ySplit: 1 }];
  autoWidth(cleanSheet, 12, 26);

  // 4. Analysis Sheet (Formula-driven replicating Excel dashboard)
  const cleanEndRow = cleanRows.length + 1;
  const analysisSheet = workbook.addWorksheet('Analysis');
  analysisSheet.mergeCells('A1:G1');
  const anHeader = analysisSheet.getCell('A1');
  anHeader.value = 'Formula-Driven Sales Analysis (Dynamic Excel Formulas referencing Clean_Data)';
  anHeader.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
  anHeader.fill = NAVY_FILL;
  analysisSheet.getRow(1).height = 28;

  // Overall KPI Formula Block
  analysisSheet.getRow(3).values = ['KPI Metric', 'Formula Value', 'Verified Benchmark'];
  styleHeaderRow(analysisSheet.getRow(3), LIGHT_HEADER_FILL, false);
  const kpiFormulas: Array<{ label: string; formula: string; result: number; fmt: string }> = [
    {
      label: 'Total Revenue (Rs.)',
      formula: `SUM(Clean_Data!$K$2:$K$${cleanEndRow})`,
      result: analytics.kpis.totalRevenue,
      fmt: '#,##0.00',
    },
    {
      label: 'Total Valid Orders',
      formula: `COUNTA(Clean_Data!$A$2:$A$${cleanEndRow})`,
      result: analytics.kpis.totalOrders,
      fmt: '#,##0',
    },
    {
      label: 'Total Units Sold',
      formula: `SUM(Clean_Data!$G$2:$G$${cleanEndRow})`,
      result: analytics.kpis.totalUnits,
      fmt: '#,##0',
    },
    {
      label: 'Average Order Value (Rs.)',
      formula: `AVERAGE(Clean_Data!$K$2:$K$${cleanEndRow})`,
      result: analytics.kpis.avgOrderValue,
      fmt: '#,##0.00',
    },
    {
      label: 'Median Order Value (Rs.)',
      formula: `MEDIAN(Clean_Data!$K$2:$K$${cleanEndRow})`,
      result: analytics.revenueStats.median,
      fmt: '#,##0.00',
    },
    {
      label: 'Average Discount (%)',
      formula: `AVERAGE(Clean_Data!$I$2:$I$${cleanEndRow})`,
      result: analytics.kpis.avgDiscountPct / 100,
      fmt: '0.00%',
    },
  ];
  kpiFormulas.forEach((k, idx) => {
    const r = analysisSheet.getRow(4 + idx);
    r.getCell(1).value = k.label;
    r.getCell(2).value = { formula: k.formula, result: k.result };
    r.getCell(2).numFmt = k.fmt;
    r.getCell(3).value = k.result;
    r.getCell(3).numFmt = k.fmt;
    [1, 2, 3].forEach((c) => {
      r.getCell(c).border = BORDER_THIN;
    });
  });

  // Category Formula Summary Table starting Row 12
  analysisSheet.getRow(12).values = [
    'Category',
    'Orders (COUNTIF)',
    'Units (SUMIF)',
    'Revenue (SUMIF)',
    'Avg Order Value (AVERAGEIF)',
    'Revenue Share (%)',
  ];
  styleHeaderRow(analysisSheet.getRow(12));
  const catStartRow = 13;
  analytics.byCategory.forEach((cat, idx) => {
    const rNum = catStartRow + idx;
    const r = analysisSheet.getRow(rNum);
    r.getCell(1).value = cat.key;
    r.getCell(2).value = {
      formula: `COUNTIF(Clean_Data!$E$2:$E$${cleanEndRow}, A${rNum})`,
      result: cat.orders,
    };
    r.getCell(3).value = {
      formula: `SUMIF(Clean_Data!$E$2:$E$${cleanEndRow}, A${rNum}, Clean_Data!$G$2:$G$${cleanEndRow})`,
      result: cat.units,
    };
    r.getCell(4).value = {
      formula: `SUMIF(Clean_Data!$E$2:$E$${cleanEndRow}, A${rNum}, Clean_Data!$K$2:$K$${cleanEndRow})`,
      result: cat.revenue,
    };
    r.getCell(5).value = {
      formula: `ROUND(AVERAGEIF(Clean_Data!$E$2:$E$${cleanEndRow}, A${rNum}, Clean_Data!$K$2:$K$${cleanEndRow}), 2)`,
      result: cat.avgOrderValue,
    };
    r.getCell(6).value = {
      formula: `D${rNum}/$B$4`,
      result: cat.revenueSharePct / 100,
    };
    r.getCell(2).numFmt = '#,##0';
    r.getCell(3).numFmt = '#,##0';
    r.getCell(4).numFmt = '#,##0.00';
    r.getCell(5).numFmt = '#,##0.00';
    r.getCell(6).numFmt = '0.00%';
    [1, 2, 3, 4, 5, 6].forEach((c) => {
      r.getCell(c).border = BORDER_THIN;
    });
  });

  // Monthly Formula Summary Table
  const monthHeaderRow = catStartRow + analytics.byCategory.length + 2;
  analysisSheet.getRow(monthHeaderRow).values = [
    'Month',
    'Label',
    'Orders (COUNTIF)',
    'Units (SUMIF)',
    'Revenue (SUMIF)',
    'Revenue Share (%)',
  ];
  styleHeaderRow(analysisSheet.getRow(monthHeaderRow));
  analytics.byMonth.forEach((m, idx) => {
    const rNum = monthHeaderRow + 1 + idx;
    const r = analysisSheet.getRow(rNum);
    r.getCell(1).value = m.key;
    r.getCell(2).value = m.label;
    r.getCell(3).value = {
      formula: `COUNTIF(Clean_Data!$L$2:$L$${cleanEndRow}, A${rNum})`,
      result: m.orders,
    };
    r.getCell(4).value = {
      formula: `SUMIF(Clean_Data!$L$2:$L$${cleanEndRow}, A${rNum}, Clean_Data!$G$2:$G$${cleanEndRow})`,
      result: m.units,
    };
    r.getCell(5).value = {
      formula: `SUMIF(Clean_Data!$L$2:$L$${cleanEndRow}, A${rNum}, Clean_Data!$K$2:$K$${cleanEndRow})`,
      result: m.revenue,
    };
    r.getCell(6).value = {
      formula: `E${rNum}/$B$4`,
      result: m.revenueSharePct / 100,
    };
    r.getCell(3).numFmt = '#,##0';
    r.getCell(4).numFmt = '#,##0';
    r.getCell(5).numFmt = '#,##0.00';
    r.getCell(6).numFmt = '0.00%';
    [1, 2, 3, 4, 5, 6].forEach((c) => {
      r.getCell(c).border = BORDER_THIN;
    });
  });

  // Region Formula Summary Table
  const regHeaderRow = monthHeaderRow + analytics.byMonth.length + 3;
  analysisSheet.getRow(regHeaderRow).values = [
    'Region',
    'Orders (COUNTIF)',
    'Units (SUMIF)',
    'Revenue (SUMIF)',
    'Avg Order Value (AVERAGEIF)',
    'Revenue Share (%)',
  ];
  styleHeaderRow(analysisSheet.getRow(regHeaderRow));
  analytics.byRegion.forEach((reg, idx) => {
    const rNum = regHeaderRow + 1 + idx;
    const r = analysisSheet.getRow(rNum);
    r.getCell(1).value = reg.key;
    r.getCell(2).value = {
      formula: `COUNTIF(Clean_Data!$D$2:$D$${cleanEndRow}, A${rNum})`,
      result: reg.orders,
    };
    r.getCell(3).value = {
      formula: `SUMIF(Clean_Data!$D$2:$D$${cleanEndRow}, A${rNum}, Clean_Data!$G$2:$G$${cleanEndRow})`,
      result: reg.units,
    };
    r.getCell(4).value = {
      formula: `SUMIF(Clean_Data!$D$2:$D$${cleanEndRow}, A${rNum}, Clean_Data!$K$2:$K$${cleanEndRow})`,
      result: reg.revenue,
    };
    r.getCell(5).value = {
      formula: `ROUND(AVERAGEIF(Clean_Data!$D$2:$D$${cleanEndRow}, A${rNum}, Clean_Data!$K$2:$K$${cleanEndRow}), 2)`,
      result: reg.avgOrderValue,
    };
    r.getCell(6).value = {
      formula: `D${rNum}/$B$4`,
      result: reg.revenueSharePct / 100,
    };
    r.getCell(2).numFmt = '#,##0';
    r.getCell(3).numFmt = '#,##0';
    r.getCell(4).numFmt = '#,##0.00';
    r.getCell(5).numFmt = '#,##0.00';
    r.getCell(6).numFmt = '0.00%';
    [1, 2, 3, 4, 5, 6].forEach((c) => {
      r.getCell(c).border = BORDER_THIN;
    });
  });
  autoWidth(analysisSheet, 16, 36);

  // 5. Product_Analysis Sheet
  const prodSheet = workbook.addWorksheet('Product_Analysis');
  prodSheet.addRow([
    'Product',
    'Category',
    'Orders',
    'Quantity Sold',
    'Total Revenue (Rs.)',
    'Avg Selling Price (Rs.)',
    'List Unit Price (Rs.)',
    'Revenue Share (%)',
  ]);
  styleHeaderRow(prodSheet.getRow(1));
  analytics.byProduct.forEach((p, idx) => {
    const r = prodSheet.addRow([
      p.key,
      p.category,
      p.orders,
      p.units,
      p.revenue,
      p.avgSellingPrice,
      p.listPrice,
      p.revenueSharePct / 100,
    ]);
    r.getCell(3).numFmt = '#,##0';
    r.getCell(4).numFmt = '#,##0';
    r.getCell(5).numFmt = '#,##0.00';
    r.getCell(6).numFmt = '#,##0.00';
    r.getCell(7).numFmt = '#,##0.00';
    r.getCell(8).numFmt = '0.00%';
    if (idx % 2 === 1) r.eachCell((c) => (c.fill = ALT_ROW_FILL));
  });
  prodSheet.views = [{ state: 'frozen', ySplit: 1 }];
  autoWidth(prodSheet, 14, 30);

  // 6. Category_Analysis Sheet
  const catSheet = workbook.addWorksheet('Category_Analysis');
  catSheet.addRow([
    'Category',
    'Orders',
    'Quantity Sold',
    'Total Revenue (Rs.)',
    'Average Order Value (Rs.)',
    'Avg Discount (%)',
    'Revenue Share (%)',
  ]);
  styleHeaderRow(catSheet.getRow(1));
  analytics.byCategory.forEach((c) => {
    const r = catSheet.addRow([
      c.key,
      c.orders,
      c.units,
      c.revenue,
      c.avgOrderValue,
      (c.avgDiscountPct ?? 0) / 100,
      c.revenueSharePct / 100,
    ]);
    r.getCell(2).numFmt = '#,##0';
    r.getCell(3).numFmt = '#,##0';
    r.getCell(4).numFmt = '#,##0.00';
    r.getCell(5).numFmt = '#,##0.00';
    r.getCell(6).numFmt = '0.00%';
    r.getCell(7).numFmt = '0.00%';
  });
  autoWidth(catSheet, 14, 28);

  // 7. Monthly_Analysis Sheet
  const monthSheet = workbook.addWorksheet('Monthly_Analysis');
  monthSheet.addRow([
    'Month',
    'Label',
    'Orders',
    'Units Sold',
    'Revenue (Rs.)',
    'Avg Order Value (Rs.)',
    'MoM Growth (%)',
    'Revenue Share (%)',
  ]);
  styleHeaderRow(monthSheet.getRow(1));
  analytics.byMonth.forEach((m) => {
    const r = monthSheet.addRow([
      m.key,
      m.label,
      m.orders,
      m.units,
      m.revenue,
      m.avgOrderValue,
      m.momGrowthPct !== null ? m.momGrowthPct / 100 : null,
      m.revenueSharePct / 100,
    ]);
    r.getCell(3).numFmt = '#,##0';
    r.getCell(4).numFmt = '#,##0';
    r.getCell(5).numFmt = '#,##0.00';
    r.getCell(6).numFmt = '#,##0.00';
    r.getCell(7).numFmt = '0.00%';
    r.getCell(8).numFmt = '0.00%';
  });
  autoWidth(monthSheet, 14, 24);

  // 8. Summary Sheet (Cleaning Log + Automated Findings + Recommendations)
  const summarySheet = workbook.addWorksheet('Summary');
  summarySheet.addRow(['Step #', 'Cleaning Operation', 'Rows Affected', 'Analytical Reason']);
  styleHeaderRow(summarySheet.getRow(1));
  cleaningLog.forEach((step) => {
    const r = summarySheet.addRow([step.stepNumber, step.step, step.rowsAffected, step.reason]);
    r.getCell(3).numFmt = '#,##0';
  });
  summarySheet.addRow([]);
  const insRow = summarySheet.addRow(['Automated Findings', 'Observation', 'Quantitative Evidence']);
  styleHeaderRow(insRow, LIGHT_HEADER_FILL, false);
  insights.findings.forEach((f) => {
    summarySheet.addRow([f.title, f.observation, f.evidence]);
  });
  summarySheet.addRow([]);
  const recRow = summarySheet.addRow(['Recommendation Area', 'Recommended Action', 'Supporting Rationale']);
  styleHeaderRow(recRow, LIGHT_HEADER_FILL, false);
  insights.recommendations.forEach((rec) => {
    summarySheet.addRow([rec.area, rec.action, rec.rationale]);
  });
  autoWidth(summarySheet, 18, 56);

  const buf = await workbook.xlsx.writeBuffer();
  return new Uint8Array(buf as ArrayBuffer);
}

export async function buildSummaryExcelWorkbook(params: {
  analytics: AnalyticsSummary;
  cleaningLog: CleaningStepLog[];
}): Promise<Uint8Array> {
  const { analytics, cleaningLog } = params;
  const insights = generateAutomatedInsights(analytics);
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'E-Commerce Sales Performance Analytics Dashboard';
  workbook.created = new Date();

  const overview = workbook.addWorksheet('Executive_Summary');
  overview.addRow(['KPI Metric', 'Value']);
  styleHeaderRow(overview.getRow(1));
  const items: Array<[string, string | number]> = [
    ['Total Revenue (Rs.)', analytics.kpis.totalRevenue],
    ['Total Valid Orders', analytics.kpis.totalOrders],
    ['Total Units Sold', analytics.kpis.totalUnits],
    ['Average Order Value (Rs.)', analytics.kpis.avgOrderValue],
    ['Average Selling Price (Rs.)', analytics.kpis.avgSellingPrice],
    ['Distinct Customers', analytics.kpis.uniqueCustomers],
    ['Product Categories', analytics.kpis.totalCategories],
    ['Average Discount (%)', analytics.kpis.avgDiscountPct],
    ['H1 Revenue (Rs.)', analytics.kpis.h1Revenue],
    ['H2 Revenue (Rs.)', analytics.kpis.h2Revenue],
    ['Peak Month', analytics.bestMonth ? `${analytics.bestMonth.label} (${analytics.bestMonth.revenue})` : 'N/A'],
    ['Lowest Month', analytics.worstMonth ? `${analytics.worstMonth.label} (${analytics.worstMonth.revenue})` : 'N/A'],
  ];
  items.forEach(([k, v]) => {
    const r = overview.addRow([k, v]);
    if (typeof v === 'number') {
      r.getCell(2).numFmt = Number.isInteger(v) ? '#,##0' : '#,##0.00';
    }
  });
  autoWidth(overview, 18, 42);

  const catSheet = workbook.addWorksheet('Category_Summary');
  catSheet.addRow(['Category', 'Orders', 'Units', 'Revenue (Rs.)', 'AOV (Rs.)', 'Revenue Share (%)']);
  styleHeaderRow(catSheet.getRow(1));
  analytics.byCategory.forEach((c) => {
    catSheet.addRow([c.key, c.orders, c.units, c.revenue, c.avgOrderValue, c.revenueSharePct]);
  });
  autoWidth(catSheet, 14, 28);

  const prodSheet = workbook.addWorksheet('Product_Summary');
  prodSheet.addRow(['Product', 'Category', 'Orders', 'Units', 'Revenue (Rs.)', 'Avg Selling Price (Rs.)', 'Share (%)']);
  styleHeaderRow(prodSheet.getRow(1));
  analytics.byProduct.forEach((p) => {
    prodSheet.addRow([p.key, p.category, p.orders, p.units, p.revenue, p.avgSellingPrice, p.revenueSharePct]);
  });
  autoWidth(prodSheet, 14, 30);

  const insightsSheet = workbook.addWorksheet('Insights_And_Cleaning');
  insightsSheet.addRow(['Cleaning Step', 'Rows Affected', 'Reason']);
  styleHeaderRow(insightsSheet.getRow(1));
  cleaningLog.forEach((s) => insightsSheet.addRow([s.step, s.rowsAffected, s.reason]));
  insightsSheet.addRow([]);
  const recHeader = insightsSheet.addRow(['Recommendation Area', 'Action', 'Rationale']);
  styleHeaderRow(recHeader, LIGHT_HEADER_FILL, false);
  insights.recommendations.forEach((rec) => insightsSheet.addRow([rec.area, rec.action, rec.rationale]));
  autoWidth(insightsSheet, 18, 52);

  const buf = await workbook.xlsx.writeBuffer();
  return new Uint8Array(buf as ArrayBuffer);
}
