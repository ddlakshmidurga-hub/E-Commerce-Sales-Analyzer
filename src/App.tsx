import { useCallback, useEffect, useMemo, useState } from 'react';
import Papa from 'papaparse';
import { RotateCcw, AlertCircle } from 'lucide-react';
import { UploadWorkspace } from './components/UploadWorkspace';
import { Sidebar, NAV_ITEMS, type NavSectionId } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { GlobalFilterBar } from './components/GlobalFilterBar';
import { OverviewView } from './components/views/OverviewView';
import { CodeAuditView } from './components/views/CodeAuditView';
import { ProductAnalysisView } from './components/views/ProductAnalysisView';
import { CategoryAnalysisView } from './components/views/CategoryAnalysisView';
import { TimeAnalysisView } from './components/views/TimeAnalysisView';
import { RegionAnalysisView } from './components/views/RegionAnalysisView';
import { PaymentAnalysisView } from './components/views/PaymentAnalysisView';
import { DiscountAnalysisView } from './components/views/DiscountAnalysisView';
import { DataCleaningView } from './components/views/DataCleaningView';
import { ValidationView } from './components/views/ValidationView';
import { InsightsView } from './components/views/InsightsView';
import { ExportsView } from './components/views/ExportsView';
import { ProjectInfoFilesView } from './components/views/ProjectInfoFilesView';
import {
  buildValidationComparison,
  cleanRawDataset,
  computeAnalytics,
  filterOrders,
  generateAutomatedInsights,
  getDefaultFilters,
  parseCleanCsv,
  parseCsvString,
} from './lib/analyticsEngine';
import {
  buildCompleteExcelWorkbook,
  buildSummaryExcelWorkbook,
  cleanRecordsToCsv,
  objectsToCsv,
} from './lib/excelExport';
import { analyzeSourceCode } from './lib/sourceCodeAnalyzer';
import { buildSalesPdfReport, renderDashboardChartsForPdf } from './lib/pdfReport';
import type {
  CleanSalesRecord,
  FilterState,
  RawSalesRecord,
  ReferenceResultsJson,
  UploadedFileMetadata,
} from './types/analytics';

function countActiveFilters(applied: FilterState, defaults: FilterState): number {
  let cnt = 0;
  if (applied.dateStart && applied.dateStart !== defaults.dateStart) cnt += 1;
  if (applied.dateEnd && applied.dateEnd !== defaults.dateEnd) cnt += 1;
  if (applied.categories.length > 0) cnt += 1;
  if (applied.products.length > 0) cnt += 1;
  if (applied.regions.length > 0) cnt += 1;
  if (applied.paymentMethods.length > 0) cnt += 1;
  if (applied.priceMin !== defaults.priceMin || applied.priceMax !== defaults.priceMax) cnt += 1;
  if (applied.discountMin !== defaults.discountMin || applied.discountMax !== defaults.discountMax)
    cnt += 1;
  return cnt;
}

function triggerBrowserDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const SECTION_SUBTITLES: Record<NavSectionId, string> = {
  overview: 'Transforming raw sales data into actionable business insights.',
  code_audit: 'Operations extracted from uploaded source code and verified against datasets.',
  products: 'SKU-level revenue, unit velocity, pricing, and share diagnostics.',
  categories: 'Category performance, average order value benchmarks, and mix.',
  time: 'Monthly, daily, quarterly, and half-year seasonality trends.',
  regions: 'Geographic revenue concentration and category-region demand.',
  payments: 'Checkout preferences, order share, and payment ticket size.',
  discounts: 'Markdown impact, tier elasticity, and price-revenue distributions.',
  cleaning: '8-step preprocessing audit trail and raw-to-clean reconciliation.',
  validation: 'Automated parity verification against Clean CSV, Notebook & Excel.',
  insights: 'Observed findings separated from actionable business strategy.',
  exports: 'Downloadable PDF audit report, formula-driven Excel workbooks, and CSVs.',
  project: 'Internship report summary, file uploads, and original report figures.',
};

async function parseFileToCsvText(file: File): Promise<string> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.csv')) {
    return file.text();
  }
  if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
    const arrayBuf = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuf);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    const base64 = btoa(binary);
    const res = await fetch('/api/upload/parse-xlsx', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ base64, filename: file.name }),
    });
    if (!res.ok) {
      const errData = (await res.json()) as { error?: string };
      throw new Error(errData.error ?? 'Failed to parse Excel workbook.');
    }
    const parsed = (await res.json()) as { rows: Array<Record<string, string>> };
    return Papa.unparse(parsed.rows);
  }
  throw new Error(`Unsupported file "${file.name}". Please upload a CSV or Excel (.xlsx/.xls) file.`);
}

export default function App() {
  const [workspaceMode, setWorkspaceMode] = useState<'upload' | 'dashboard'>('upload');
  const [activeSection, setActiveSection] = useState<NavSectionId>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [filtersExpanded, setFiltersExpanded] = useState(false);

  const [loadingDefaults, setLoadingDefaults] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [sourceFileInfo, setSourceFileInfo] = useState<{
    name: string;
    text: string;
    size: number;
  } | null>(null);
  const [rawRows, setRawRows] = useState<RawSalesRecord[]>([]);
  const [cleanCsvRows, setCleanCsvRows] = useState<CleanSalesRecord[]>([]);
  const [pipelineActivated, setPipelineActivated] = useState(false);
  const [referenceJson, setReferenceJson] = useState<ReferenceResultsJson | null>(null);

  const [activeRawName, setActiveRawName] = useState('');
  const [activeCleanName, setActiveCleanName] = useState('');
  const [files, setFiles] = useState<UploadedFileMetadata[]>([]);
  const [uploadMessage, setUploadMessage] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [exportingMode, setExportingMode] = useState<'complete' | 'summary' | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [lastValidatedAt, setLastValidatedAt] = useState<string>(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );

  const loadSampleBundle = useCallback(async () => {
    setLoadingDefaults(true);
    setUploadError(null);
    setLoadError(null);
    try {
      let rawCsvText = '';
      let cleanCsvText = '';
      let notebookText = '';
      let notebookName = 'Ecommerce_Sales_Analysis_6ac27bc0.ipynb';
      let refData: ReferenceResultsJson | null = null;
      let serverFiles: Array<{ name: string; sizeBytes: number; category: string; url: string }> = [];

      const apiRes = await fetch('/api/datasets/default');
      if (apiRes.ok) {
        const json = (await apiRes.json()) as {
          rawCsv: string;
          cleanCsv: string;
          notebookText?: string;
          notebookName?: string;
          resultsJson: ReferenceResultsJson;
          files: Array<{ name: string; sizeBytes: number; category: string; url: string }>;
        };
        rawCsvText = json.rawCsv;
        cleanCsvText = json.cleanCsv;
        notebookText = json.notebookText ?? '';
        notebookName = json.notebookName ?? notebookName;
        refData = json.resultsJson;
        serverFiles = json.files;
      } else {
        const [r1, r2, r3, r4] = await Promise.all([
          fetch('/assets/aistudio/ecommerce_sales_raw_d64524cb.csv'),
          fetch('/assets/aistudio/ecommerce_sales_clean_4fd5cb0f.csv'),
          fetch('/assets/aistudio/results_35a5e81b.json'),
          fetch('/assets/aistudio/Ecommerce_Sales_Analysis_6ac27bc0.ipynb'),
        ]);
        rawCsvText = await r1.text();
        cleanCsvText = await r2.text();
        refData = (await r3.json()) as ReferenceResultsJson;
        notebookText = await r4.text();
      }

      const parsedRaw = parseCsvString<RawSalesRecord>(rawCsvText).rows;
      const parsedClean = parseCleanCsv(cleanCsvText);

      setSourceFileInfo({
        name: notebookName,
        text: notebookText,
        size: notebookText.length,
      });
      setRawRows(parsedRaw);
      setCleanCsvRows(parsedClean);
      setPipelineActivated(false);
      setReferenceJson(refData);
      setActiveRawName('ecommerce_sales_raw_d64524cb.csv');
      setActiveCleanName('ecommerce_sales_clean_4fd5cb0f.csv');

      const mappedFiles: UploadedFileMetadata[] = serverFiles.map((f, idx) => ({
        id: `builtin-${idx}`,
        name: f.name,
        category:
          f.category === 'raw_csv' ||
          f.category === 'clean_csv' ||
          f.category === 'excel' ||
          f.category === 'notebook' ||
          f.category === 'report_pdf' ||
          f.category === 'image'
            ? f.category
            : 'excel',
        sizeBytes: f.sizeBytes,
        uploadedAt: 'Sample Internship File',
        status:
          f.name.includes('clean') || f.name.includes('raw') || f.name.endsWith('.ipynb')
            ? 'Active'
            : f.name.endsWith('.json')
              ? 'Validated'
              : 'Reference',
        rowCount: f.name.includes('raw')
          ? parsedRaw.length
          : f.name.includes('clean')
            ? parsedClean.length
            : undefined,
        colCount: f.name.includes('raw') ? 11 : f.name.includes('clean') ? 12 : undefined,
      }));
      setFiles(mappedFiles);
      setUploadMessage('Loaded sample internship Source Code (.ipynb), Raw CSV, and Clean CSV.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load sample datasets.';
      setUploadError(msg);
      setLoadError(msg);
    } finally {
      setLoadingDefaults(false);
    }
  }, []);

  const cleaningResult = useMemo(() => {
    if (rawRows.length === 0) return null;
    try {
      return cleanRawDataset(rawRows);
    } catch {
      return null;
    }
  }, [rawRows]);

  const sourceAnalysis = useMemo(() => {
    if (!sourceFileInfo) return null;
    return analyzeSourceCode(
      sourceFileInfo.name,
      sourceFileInfo.text,
      sourceFileInfo.size,
      cleaningResult
    );
  }, [sourceFileInfo, cleaningResult]);

  const activeCleanRows = useMemo(() => {
    if (cleanCsvRows.length > 0 && !pipelineActivated) return cleanCsvRows;
    if (cleaningResult) return cleaningResult.cleanRows;
    return cleanCsvRows;
  }, [cleanCsvRows, pipelineActivated, cleaningResult]);

  const defaultFilters = useMemo(() => getDefaultFilters(activeCleanRows), [activeCleanRows]);
  const [draftFilters, setDraftFilters] = useState<FilterState>(defaultFilters);
  const [appliedFilters, setAppliedFilters] = useState<FilterState>(defaultFilters);

  useEffect(() => {
    setDraftFilters(defaultFilters);
    setAppliedFilters(defaultFilters);
  }, [defaultFilters]);

  const filteredOrders = useMemo(
    () => filterOrders(activeCleanRows, appliedFilters),
    [activeCleanRows, appliedFilters]
  );

  const analytics = useMemo(() => computeAnalytics(filteredOrders), [filteredOrders]);
  const cleanCsvAnalytics = useMemo(
    () => (cleanCsvRows.length > 0 ? computeAnalytics(cleanCsvRows) : null),
    [cleanCsvRows]
  );
  const pipelineAnalytics = useMemo(
    () => (cleaningResult ? computeAnalytics(cleaningResult.cleanRows) : null),
    [cleaningResult]
  );

  const insights = useMemo(() => generateAutomatedInsights(analytics), [analytics]);
  const validationRows = useMemo(
    () => buildValidationComparison(analytics, cleanCsvAnalytics, pipelineAnalytics, referenceJson),
    [analytics, cleanCsvAnalytics, pipelineAnalytics, referenceJson]
  );

  const availableCategories = useMemo(
    () => Array.from(new Set(activeCleanRows.map((r) => r.Category))).sort(),
    [activeCleanRows]
  );
  const availableRegions = useMemo(
    () => Array.from(new Set(activeCleanRows.map((r) => r.Region))).sort(),
    [activeCleanRows]
  );
  const availablePayments = useMemo(
    () => Array.from(new Set(activeCleanRows.map((r) => r.Payment_Method))).sort(),
    [activeCleanRows]
  );
  const availableProducts = useMemo(
    () => Array.from(new Set(activeCleanRows.map((r) => r.Product))).sort(),
    [activeCleanRows]
  );

  const activeFilterCount = useMemo(
    () => countActiveFilters(appliedFilters, defaultFilters),
    [appliedFilters, defaultFilters]
  );

  const handleApplyFilters = () => setAppliedFilters({ ...draftFilters });
  const handleResetFilters = () => {
    setDraftFilters({ ...defaultFilters });
    setAppliedFilters({ ...defaultFilters });
  };

  const handleSelectSourceFile = async (file: File) => {
    setUploadError(null);
    try {
      const text = await file.text();
      setSourceFileInfo({ name: file.name, text, size: file.size });
      setFiles((prev) => [
        {
          id: `src-${Date.now()}-${file.name}`,
          name: file.name,
          category: 'notebook',
          sizeBytes: file.size,
          uploadedAt: new Date().toLocaleTimeString(),
          status: 'Active',
        },
        ...prev.filter((f) => f.name !== file.name),
      ]);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to read source code file.');
    }
  };

  const handleSelectRawFile = async (file: File) => {
    setUploadError(null);
    try {
      const csvText = await parseFileToCsvText(file);
      const { rows, headers } = parseCsvString<RawSalesRecord>(csvText);
      cleanRawDataset(rows); // validate required columns immediately
      setRawRows(rows);
      setActiveRawName(file.name);
      setReferenceJson(null);
      setFiles((prev) => [
        {
          id: `raw-${Date.now()}-${file.name}`,
          name: file.name,
          category: 'raw_csv',
          sizeBytes: file.size,
          uploadedAt: new Date().toLocaleTimeString(),
          status: 'Active',
          rowCount: rows.length,
          colCount: headers.length,
        },
        ...prev.filter((f) => f.name !== file.name),
      ]);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to parse raw dataset.');
    }
  };

  const handleSelectCleanFile = async (file: File) => {
    setUploadError(null);
    try {
      const csvText = await parseFileToCsvText(file);
      const parsedClean = parseCleanCsv(csvText);
      setCleanCsvRows(parsedClean);
      setPipelineActivated(false);
      setActiveCleanName(file.name);
      setReferenceJson(null);
      setFiles((prev) => [
        {
          id: `clean-${Date.now()}-${file.name}`,
          name: file.name,
          category: 'clean_csv',
          sizeBytes: file.size,
          uploadedAt: new Date().toLocaleTimeString(),
          status: 'Active',
          rowCount: parsedClean.length,
          colCount: 12,
        },
        ...prev.filter((f) => f.name !== file.name),
      ]);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to parse cleaned dataset.');
    }
  };

  const handleGenerateDashboard = () => {
    if (cleanCsvRows.length === 0 && cleaningResult) {
      setPipelineActivated(true);
      setActiveCleanName(`${activeRawName} (Auto-Cleaned)`);
    }
    setActiveSection('overview');
    setWorkspaceMode('dashboard');
  };

  const handleDownloadPdf = async () => {
    if (filteredOrders.length === 0) return;
    setExportingPdf(true);
    try {
      const chartImages = await renderDashboardChartsForPdf(analytics);
      const pdfBytes = buildSalesPdfReport({
        analytics,
        insights,
        sourceAnalysis,
        cleaningResult,
        validationRows,
        rawFileName: activeRawName || 'Not provided',
        cleanFileName: activeCleanName || 'Generated Clean Dataset',
        activeFilterCount,
        chartImages,
      });
      const blob = new Blob([pdfBytes as unknown as BlobPart], { type: 'application/pdf' });
      triggerBrowserDownload(blob, 'Sales_Performance_Audit_Report.pdf');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleDownloadCsv = (
    kind: 'cleaned' | 'filtered' | 'product' | 'category' | 'monthly' | 'region'
  ) => {
    let csvContent = '';
    let filename = 'export.csv';

    if (kind === 'cleaned') {
      csvContent = cleanRecordsToCsv(activeCleanRows);
      filename = 'ecommerce_sales_clean.csv';
    } else if (kind === 'filtered') {
      csvContent = cleanRecordsToCsv(filteredOrders);
      filename = 'ecommerce_sales_filtered.csv';
    } else if (kind === 'product') {
      csvContent = objectsToCsv(
        analytics.byProduct.map((p) => ({
          Product: p.key,
          Category: p.category,
          Orders: p.orders,
          Quantity_Sold: p.units,
          Total_Revenue: p.revenue,
          Avg_Selling_Price: p.avgSellingPrice,
          Revenue_Share_Pct: p.revenueSharePct,
        }))
      );
      filename = 'product_wise_sales_summary.csv';
    } else if (kind === 'category') {
      csvContent = objectsToCsv(
        analytics.byCategory.map((c) => ({
          Category: c.key,
          Orders: c.orders,
          Quantity_Sold: c.units,
          Total_Revenue: c.revenue,
          Avg_Order_Value: c.avgOrderValue,
          Revenue_Share_Pct: c.revenueSharePct,
        }))
      );
      filename = 'category_wise_sales_summary.csv';
    } else if (kind === 'monthly') {
      csvContent = objectsToCsv(
        analytics.byMonth.map((m) => ({
          Month: m.key,
          Label: m.label,
          Orders: m.orders,
          Quantity_Sold: m.units,
          Total_Revenue: m.revenue,
          Avg_Order_Value: m.avgOrderValue,
          MoM_Growth_Pct: m.momGrowthPct ?? '',
          Revenue_Share_Pct: m.revenueSharePct,
        }))
      );
      filename = 'monthly_sales_summary.csv';
    } else if (kind === 'region') {
      csvContent = objectsToCsv(
        analytics.byRegion.map((r) => ({
          Region: r.key,
          Orders: r.orders,
          Quantity_Sold: r.units,
          Total_Revenue: r.revenue,
          Avg_Order_Value: r.avgOrderValue,
          Revenue_Share_Pct: r.revenueSharePct,
        }))
      );
      filename = 'region_wise_sales_summary.csv';
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    triggerBrowserDownload(blob, filename);
  };

  const handleDownloadExcel = async (mode: 'complete' | 'summary') => {
    setExportingMode(mode);
    try {
      const payload = {
        mode,
        rawRows,
        cleanRows: filteredOrders,
        cleaningLog: cleaningResult?.cleaningLog ?? [],
      };
      const res = await fetch('/api/export/excel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const blob = await res.blob();
        triggerBrowserDownload(
          blob,
          mode === 'complete' ? 'sales_analysis_complete.xlsx' : 'ecommerce_sales_summary.xlsx'
        );
        return;
      }
      const bytes =
        mode === 'complete'
          ? await buildCompleteExcelWorkbook({
              rawRows,
              cleanRows: filteredOrders,
              cleaningLog: cleaningResult?.cleaningLog ?? [],
              analytics,
            })
          : await buildSummaryExcelWorkbook({
              analytics,
              cleaningLog: cleaningResult?.cleaningLog ?? [],
            });
      const blob = new Blob([bytes as unknown as BlobPart], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      triggerBrowserDownload(
        blob,
        mode === 'complete' ? 'sales_analysis_complete.xlsx' : 'ecommerce_sales_summary.xlsx'
      );
    } finally {
      setExportingMode(null);
    }
  };

  const handleUploadFileFromManager = async (
    file: File,
    targetRole: 'auto' | 'raw_csv' | 'clean_csv'
  ) => {
    setUploadMessage(null);
    setUploadError(null);
    const lower = file.name.toLowerCase();

    try {
      if (lower.endsWith('.ipynb') || lower.endsWith('.py')) {
        await handleSelectSourceFile(file);
        setUploadMessage(`Analyzed uploaded source code "${file.name}".`);
        return;
      }
      if (lower.endsWith('.csv') || lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
        const isRaw = targetRole === 'raw_csv' || (targetRole === 'auto' && lower.includes('raw'));
        if (isRaw) {
          await handleSelectRawFile(file);
          setUploadMessage(`Loaded "${file.name}" as Raw Dataset.`);
        } else {
          await handleSelectCleanFile(file);
          setUploadMessage(`Loaded "${file.name}" as Cleaned Dataset.`);
        }
        return;
      }
      if (lower.endsWith('.pdf') || lower.endsWith('.png') || lower.endsWith('.jpg') || lower.endsWith('.jpeg')) {
        const category: UploadedFileMetadata['category'] = lower.endsWith('.pdf') ? 'report_pdf' : 'image';
        setFiles((prev) => [
          {
            id: `up-${Date.now()}-${file.name}`,
            name: file.name,
            category,
            sizeBytes: file.size,
            uploadedAt: new Date().toLocaleTimeString(),
            status: 'Reference',
          },
          ...prev,
        ]);
        setUploadMessage(`Registered reference file "${file.name}".`);
        return;
      }
      throw new Error(`Unsupported file format for "${file.name}".`);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'File upload failed.');
    }
  };

  if (workspaceMode === 'upload') {
    return (
      <UploadWorkspace
        sourceAnalysis={sourceAnalysis}
        rawRows={rawRows}
        rawFileName={activeRawName}
        cleanRows={activeCleanRows}
        cleanFileName={activeCleanName || (cleaningResult ? 'Auto-cleaned from Raw' : '')}
        cleaningResult={cleaningResult}
        uploadError={uploadError}
        loadingDefaults={loadingDefaults}
        onSelectSourceFile={handleSelectSourceFile}
        onSelectRawFile={handleSelectRawFile}
        onSelectCleanFile={handleSelectCleanFile}
        onLoadSampleBundle={loadSampleBundle}
        onGenerateDashboard={handleGenerateDashboard}
      />
    );
  }

  const currentNav = NAV_ITEMS.find((n) => n.id === activeSection)!;

  return (
    <div className="min-h-screen flex bg-[#F0F7FF] text-[#0F172A]">
      <Sidebar
        activeSection={activeSection}
        onSelect={setActiveSection}
        onReturnToUpload={() => setWorkspaceMode('upload')}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        cleanRowCount={activeCleanRows.length}
        filteredRowCount={filteredOrders.length}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          sectionTitle={currentNav.label}
          sectionSubtitle={SECTION_SUBTITLES[activeSection]}
          filteredCount={filteredOrders.length}
          totalCount={activeCleanRows.length}
          activeFilterCount={activeFilterCount}
          filtersExpanded={filtersExpanded}
          onToggleFilters={() => setFiltersExpanded((v) => !v)}
          onQuickExportPdf={handleDownloadPdf}
          exportingPdf={exportingPdf}
          onQuickExportExcel={() => handleDownloadExcel('complete')}
          exportingExcel={exportingMode !== null}
          onReturnToUpload={() => setWorkspaceMode('upload')}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          datasetSourceLabel={pipelineActivated ? 'Pipeline Clean' : 'Clean Dataset'}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6">
          <div className="max-w-[1440px] mx-auto">
            {filtersExpanded && (
              <GlobalFilterBar
                draft={draftFilters}
                defaults={defaultFilters}
                availableCategories={availableCategories}
                availableRegions={availableRegions}
                availablePayments={availablePayments}
                availableProducts={availableProducts}
                onChangeDraft={setDraftFilters}
                onApply={handleApplyFilters}
                onReset={handleResetFilters}
                onClearAll={handleResetFilters}
              />
            )}

            {loadError ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  <span>{loadError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setWorkspaceMode('upload')}
                  className="rounded-lg bg-rose-700 text-white px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  Back to Upload
                </button>
              </div>
            ) : filteredOrders.length === 0 &&
              activeSection !== 'cleaning' &&
              activeSection !== 'validation' &&
              activeSection !== 'code_audit' &&
              activeSection !== 'project' ? (
              <section
                data-testid="empty-filter-state"
                className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-3"
              >
                <h2 className="text-base font-bold text-[#0F2942]">
                  No Transactions Match Current Filters
                </h2>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Your active Global Filters returned 0 orders. Reset or adjust your filter criteria to restore visualizations.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F4E79] text-white px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset All Filters
                </button>
              </section>
            ) : (
              <>
                {activeSection === 'overview' && (
                  <OverviewView
                    analytics={analytics}
                    insights={insights}
                    sourceAnalysis={sourceAnalysis}
                    cleaningResult={cleaningResult}
                    onOpenCodeAudit={() => setActiveSection('code_audit')}
                    onDownloadPdf={handleDownloadPdf}
                  />
                )}
                {activeSection === 'code_audit' && (
                  <CodeAuditView
                    sourceAnalysis={sourceAnalysis}
                    cleaningResult={cleaningResult}
                    rawFileName={activeRawName}
                    cleanFileName={activeCleanName || 'Auto-cleaned dataset'}
                    cleanRowCount={activeCleanRows.length}
                    onDownloadPdf={handleDownloadPdf}
                    exportingPdf={exportingPdf}
                  />
                )}
                {activeSection === 'products' && <ProductAnalysisView analytics={analytics} />}
                {activeSection === 'categories' && <CategoryAnalysisView analytics={analytics} />}
                {activeSection === 'time' && <TimeAnalysisView analytics={analytics} />}
                {activeSection === 'regions' && <RegionAnalysisView analytics={analytics} />}
                {activeSection === 'payments' && <PaymentAnalysisView analytics={analytics} />}
                {activeSection === 'discounts' && (
                  <DiscountAnalysisView analytics={analytics} orders={filteredOrders} />
                )}
                {activeSection === 'cleaning' && (
                  <DataCleaningView
                    cleaningResult={cleaningResult}
                    activeCleanRows={activeCleanRows}
                    pipelineActivated={pipelineActivated}
                    onRunPipelineAndActivate={() => {
                      setPipelineActivated(true);
                      setActiveCleanName('Raw→Clean 8-Step Pipeline');
                    }}
                    onDownloadCleanCsv={() => handleDownloadCsv('cleaned')}
                  />
                )}
                {activeSection === 'validation' && (
                  <ValidationView
                    rows={validationRows}
                    activeFilterCount={activeFilterCount}
                    lastValidatedAt={lastValidatedAt}
                    onRerunValidation={() =>
                      setLastValidatedAt(
                        new Date().toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })
                      )
                    }
                    onResetFilters={handleResetFilters}
                  />
                )}
                {activeSection === 'insights' && <InsightsView insights={insights} />}
                {activeSection === 'exports' && (
                  <ExportsView
                    analytics={analytics}
                    cleanRowsCount={activeCleanRows.length}
                    filteredRowsCount={filteredOrders.length}
                    onDownloadCsv={handleDownloadCsv}
                    onDownloadExcel={handleDownloadExcel}
                    exportingMode={exportingMode}
                    onDownloadPdf={handleDownloadPdf}
                    exportingPdf={exportingPdf}
                    filteredOrders={filteredOrders}
                  />
                )}
                {activeSection === 'project' && (
                  <ProjectInfoFilesView
                    files={files}
                    activeRawName={activeRawName}
                    activeCleanName={activeCleanName}
                    onUploadFile={handleUploadFileFromManager}
                    onResetDefaultDatasets={loadSampleBundle}
                    uploadMessage={uploadMessage}
                    uploadError={uploadError}
                  />
                )}
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
