import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ExcelJS from 'exceljs';
import {
  buildValidationComparison,
  cleanRawDataset,
  computeAnalytics,
  filterOrders,
  generateAutomatedInsights,
  getDefaultFilters,
  inspectRawDataset,
  parseCleanCsv,
  parseCsvString,
} from './analyticsEngine';
import { buildCompleteExcelWorkbook, buildSummaryExcelWorkbook, cleanRecordsToCsv } from './excelExport';
import { analyzeSourceCode } from './sourceCodeAnalyzer';
import { buildSalesPdfReport } from './pdfReport';
import type { RawSalesRecord, ReferenceResultsJson } from '../types/analytics';

const ASSETS_DIR = path.resolve(process.cwd(), 'public/assets/aistudio');
const rawCsvText = fs.readFileSync(path.join(ASSETS_DIR, 'ecommerce_sales_raw_d64524cb.csv'), 'utf-8');
const cleanCsvText = fs.readFileSync(path.join(ASSETS_DIR, 'ecommerce_sales_clean_4fd5cb0f.csv'), 'utf-8');
const referenceJson: ReferenceResultsJson = JSON.parse(
  fs.readFileSync(path.join(ASSETS_DIR, 'results_35a5e81b.json'), 'utf-8')
);

test('raw inspection detects all documented data quality defects', () => {
  const { rows: rawRows, headers } = parseCsvString<RawSalesRecord>(rawCsvText);
  assert.equal(rawRows.length, referenceJson.raw_rows);
  assert.equal(headers.length, referenceJson.raw_cols);

  const inspection = inspectRawDataset(rawRows);
  assert.equal(inspection.rawRows, 1000);
  assert.equal(inspection.rawCols, 11);
  assert.equal(inspection.rawDuplicates, referenceJson.raw_duplicates);
  assert.equal(inspection.distinctCategoryLabels, referenceJson.raw_category_labels);
  assert.equal(inspection.distinctPaymentLabels, referenceJson.raw_payment_labels);
  assert.deepEqual(inspection.missingByColumn, referenceJson.missing_by_column);
  assert.equal(inspection.dmyDatesCount, 30);
  assert.equal(inspection.zeroOrNegativeQtyCount, 5);
});

test('8-step cleaning pipeline matches clean CSV and notebook reference exactly', () => {
  const { rows: rawRows } = parseCsvString<RawSalesRecord>(rawCsvText);
  const cleanResult = cleanRawDataset(rawRows);
  const cleanCsvRecords = parseCleanCsv(cleanCsvText);

  assert.equal(cleanResult.cleanRows.length, referenceJson.clean_rows);
  assert.equal(cleanResult.rowsRemoved, referenceJson.rows_removed);
  assert.equal(cleanResult.cleaningLog.length, 8);
  assert.equal(cleanResult.missingValuesAfter, 0);

  for (let i = 0; i < referenceJson.cleaning_log.length; i++) {
    assert.equal(cleanResult.cleaningLog[i].rowsAffected, referenceJson.cleaning_log[i].rows_affected);
  }

  // Row-by-row parity between cleaned raw pipeline and clean CSV
  assert.equal(cleanResult.cleanRows.length, cleanCsvRecords.length);
  const pipeSum = cleanResult.cleanRows.reduce((s, r) => s + r.Revenue, 0);
  const csvSum = cleanCsvRecords.reduce((s, r) => s + r.Revenue, 0);
  assert.ok(Math.abs(pipeSum - csvSum) < 0.01);
  assert.ok(Math.abs(pipeSum - referenceJson.total_revenue) < 0.01);
});

test('descriptive statistics, groupings, monthly trends, and correlations match reference JSON', () => {
  const cleanCsvRecords = parseCleanCsv(cleanCsvText);
  const analytics = computeAnalytics(cleanCsvRecords);

  assert.equal(analytics.kpis.totalOrders, referenceJson.total_orders);
  assert.equal(analytics.kpis.totalRevenue, referenceJson.total_revenue);
  assert.equal(analytics.kpis.totalUnits, referenceJson.total_units);
  assert.equal(analytics.kpis.uniqueCustomers, referenceJson.unique_customers);
  assert.equal(analytics.kpis.avgDiscountPct, referenceJson.avg_discount_pct);
  assert.equal(analytics.kpis.dateMin, referenceJson.date_min);
  assert.equal(analytics.kpis.dateMax, referenceJson.date_max);
  assert.equal(analytics.kpis.h1Revenue, referenceJson.h1_revenue);
  assert.equal(analytics.kpis.h2Revenue, referenceJson.h2_revenue);
  assert.equal(analytics.kpis.h2VsH1GrowthPct, referenceJson.h2_vs_h1_growth_pct);
  assert.equal(analytics.octNovSharePct, referenceJson.oct_nov_share_pct);

  assert.deepEqual(analytics.revenueStats, {
    mean: referenceJson.revenue_stats.mean,
    median: referenceJson.revenue_stats.median,
    mode: referenceJson.revenue_stats.mode,
    modeCount: referenceJson.revenue_stats.mode_count,
    min: referenceJson.revenue_stats.min,
    max: referenceJson.revenue_stats.max,
    std: referenceJson.revenue_stats.std,
  });

  assert.deepEqual(analytics.quantityStats, {
    mean: referenceJson.quantity_stats.mean,
    median: referenceJson.quantity_stats.median,
    mode: referenceJson.quantity_stats.mode,
    modeCount: referenceJson.quantity_stats.mode_count,
    min: referenceJson.quantity_stats.min,
    max: referenceJson.quantity_stats.max,
    std: referenceJson.quantity_stats.std,
  });

  assert.equal(analytics.bestMonth?.key, referenceJson.best_month);
  assert.equal(analytics.worstMonth?.key, referenceJson.worst_month);
  assert.equal(analytics.byCategory[0]?.key, referenceJson.top_category);
  assert.equal(analytics.byCategory[analytics.byCategory.length - 1]?.key, referenceJson.bottom_category);
  assert.equal(analytics.byRegion[0]?.key, referenceJson.top_region);
  assert.equal(analytics.byPayment[0]?.key, referenceJson.top_payment_by_orders);

  assert.equal(analytics.discountAnalysis.corrQtyRevenue, referenceJson.corr_qty_revenue);
  assert.equal(analytics.discountAnalysis.corrDiscountQty, referenceJson.corr_discount_qty);

  for (const [cat, refStats] of Object.entries(referenceJson.by_category)) {
    const found = analytics.byCategory.find((c) => c.key === cat);
    assert.ok(found, `Missing category ${cat}`);
    assert.equal(found.revenue, refStats.revenue);
    assert.equal(found.orders, refStats.orders);
    assert.equal(found.units, refStats.units);
    assert.equal(found.avgOrderValue, refStats.avg_order);
  }

  for (const [prod, refRev] of Object.entries(referenceJson.top_products)) {
    const found = analytics.byProduct.find((p) => p.key === prod);
    assert.ok(found, `Missing product ${prod}`);
    assert.equal(found.revenue, refRev);
  }
});

test('global filters, automated insights, and validation engine behave deterministically', () => {
  const { rows: rawRows } = parseCsvString<RawSalesRecord>(rawCsvText);
  const cleanResult = cleanRawDataset(rawRows);
  const cleanCsvRecords = parseCleanCsv(cleanCsvText);

  const baselineAnalytics = computeAnalytics(cleanCsvRecords);
  const pipelineAnalytics = computeAnalytics(cleanResult.cleanRows);

  // Unfiltered validation -> 100% MATCH
  const validationAll = buildValidationComparison(
    baselineAnalytics,
    baselineAnalytics,
    pipelineAnalytics,
    referenceJson
  );
  assert.ok(validationAll.length >= 12);
  assert.ok(validationAll.every((row) => row.status === 'MATCH'));

  // Filtered validation -> reflects DIFF when subset filtered
  const defaults = getDefaultFilters(cleanCsvRecords);
  const electronicsOnly = filterOrders(cleanCsvRecords, {
    ...defaults,
    categories: ['Electronics'],
  });
  assert.equal(electronicsOnly.length, 208);
  const elecAnalytics = computeAnalytics(electronicsOnly);
  assert.equal(elecAnalytics.kpis.totalRevenue, 714531.45);

  const validationFiltered = buildValidationComparison(
    elecAnalytics,
    baselineAnalytics,
    pipelineAnalytics,
    referenceJson
  );
  assert.ok(validationFiltered.some((r) => r.status === 'DIFF'));

  // Empty filter edge case
  const emptyOrders = filterOrders(cleanCsvRecords, {
    ...defaults,
    priceMin: 999999,
  });
  assert.equal(emptyOrders.length, 0);
  const emptyAnalytics = computeAnalytics(emptyOrders);
  assert.equal(emptyAnalytics.kpis.totalOrders, 0);
  assert.equal(emptyAnalytics.kpis.totalRevenue, 0);

  // Insights
  const insights = generateAutomatedInsights(baselineAnalytics);
  assert.equal(insights.findings.length, 5);
  assert.equal(insights.recommendations.length, 5);
});

test('ExcelJS complete and summary workbooks + CSV export generate valid multi-sheet buffers', async () => {
  const { rows: rawRows } = parseCsvString<RawSalesRecord>(rawCsvText);
  const cleanResult = cleanRawDataset(rawRows);
  const analytics = computeAnalytics(cleanResult.cleanRows);

  const csvOut = cleanRecordsToCsv(cleanResult.cleanRows);
  assert.ok(csvOut.includes('Order_ID,Order_Date,Customer_ID'));
  assert.ok(csvOut.split('\n').length >= 975);

  const completeBuf = await buildCompleteExcelWorkbook({
    rawRows,
    cleanRows: cleanResult.cleanRows,
    cleaningLog: cleanResult.cleaningLog,
    analytics,
  });
  assert.ok(completeBuf.byteLength > 50000);

  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(completeBuf as unknown as ArrayBuffer);
  const sheetNames = wb.worksheets.map((ws) => ws.name);
  assert.deepEqual(sheetNames, [
    'About',
    'Raw_Data',
    'Clean_Data',
    'Analysis',
    'Product_Analysis',
    'Category_Analysis',
    'Monthly_Analysis',
    'Summary',
  ]);
  const analysisSheet = wb.getWorksheet('Analysis')!;
  const totalRevCell = analysisSheet.getCell('B4').value as { formula: string; result: number };
  assert.equal(totalRevCell.formula, 'SUM(Clean_Data!$K$2:$K$975)');
  assert.equal(totalRevCell.result, 2212355.1);

  const summaryBuf = await buildSummaryExcelWorkbook({
    analytics,
    cleaningLog: cleanResult.cleaningLog,
  });
  assert.ok(summaryBuf.byteLength > 8000);
});

test('sourceCodeAnalyzer extracts notebook and python operations and aligns with cleaning', () => {
  const { rows: rawRows } = parseCsvString<RawSalesRecord>(rawCsvText);
  const cleanResult = cleanRawDataset(rawRows);
  const nbText = fs.readFileSync(
    path.join(ASSETS_DIR, 'Ecommerce_Sales_Analysis_6ac27bc0.ipynb'),
    'utf-8'
  );
  const nbAnalysis = analyzeSourceCode(
    'Ecommerce_Sales_Analysis_6ac27bc0.ipynb',
    nbText,
    nbText.length,
    cleanResult
  );
  assert.equal(nbAnalysis.fileType, 'Jupyter Notebook (.ipynb)');
  assert.ok(nbAnalysis.libraries.includes('pandas'));
  assert.ok(nbAnalysis.libraries.includes('matplotlib'));
  assert.ok(nbAnalysis.operations.length >= 8);
  assert.ok(nbAnalysis.operations.some((o) => o.alignmentStatus === 'Verified in Data'));

  const pyText = fs.readFileSync(path.join(ASSETS_DIR, 'make_sample_data_20053eea.py'), 'utf-8');
  const pyAnalysis = analyzeSourceCode('make_sample_data.py', pyText, pyText.length, null);
  assert.equal(pyAnalysis.fileType, 'Python Script (.py)');
  assert.ok(pyAnalysis.libraries.includes('numpy'));
});

test('flexible CSV header alias mapping handles alternative column names', () => {
  const altCsv = [
    'Date,Product Category,Product Name,Qty,Price,Payment,Zone,Sales',
    '2025-05-10,Electronics,Smart Watch,2,2999,UPI,South,5998',
    '11/05/2025,Fashion,Denim Jeans,1,1299,Credit Card,North,1299',
  ].join('\n');
  const parsed = parseCleanCsv(altCsv);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].Product, 'Smart Watch');
  assert.equal(parsed[1].Order_Date, '2025-05-11');
  const summary = computeAnalytics(parsed);
  assert.equal(summary.kpis.totalRevenue, 7297);
});

test('buildSalesPdfReport generates valid PDF bytes containing execution audit and KPIs', () => {
  const { rows: rawRows } = parseCsvString<RawSalesRecord>(rawCsvText);
  const cleanResult = cleanRawDataset(rawRows);
  const cleanCsvRecords = parseCleanCsv(cleanCsvText);
  const analytics = computeAnalytics(cleanCsvRecords);
  const insights = generateAutomatedInsights(analytics);
  const nbText = fs.readFileSync(
    path.join(ASSETS_DIR, 'Ecommerce_Sales_Analysis_6ac27bc0.ipynb'),
    'utf-8'
  );
  const sourceAnalysis = analyzeSourceCode(
    'Ecommerce_Sales_Analysis_6ac27bc0.ipynb',
    nbText,
    nbText.length,
    cleanResult
  );
  const validationRows = buildValidationComparison(
    analytics,
    analytics,
    computeAnalytics(cleanResult.cleanRows),
    referenceJson
  );

  const pdfBytes = buildSalesPdfReport({
    analytics,
    insights,
    sourceAnalysis,
    cleaningResult: cleanResult,
    validationRows,
    rawFileName: 'ecommerce_sales_raw.csv',
    cleanFileName: 'ecommerce_sales_clean.csv',
    activeFilterCount: 0,
  });

  assert.ok(pdfBytes.byteLength > 10000);
  const header = Buffer.from(pdfBytes.slice(0, 5)).toString('ascii');
  assert.equal(header, '%PDF-');
});
