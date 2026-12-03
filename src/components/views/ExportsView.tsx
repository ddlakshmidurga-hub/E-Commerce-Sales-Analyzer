import { FileSpreadsheet, FileText, Download, FileDown } from 'lucide-react';
import type { AnalyticsSummary, CleanSalesRecord } from '../../types/analytics';

interface ExportsViewProps {
  analytics: AnalyticsSummary;
  cleanRowsCount: number;
  filteredRowsCount: number;
  onDownloadCsv: (
    kind: 'cleaned' | 'filtered' | 'product' | 'category' | 'monthly' | 'region'
  ) => void;
  onDownloadExcel: (mode: 'complete' | 'summary') => void;
  exportingMode: 'complete' | 'summary' | null;
  onDownloadPdf: () => void;
  exportingPdf: boolean;
  filteredOrders: CleanSalesRecord[];
}

export function ExportsView({
  analytics,
  cleanRowsCount,
  filteredRowsCount,
  onDownloadCsv,
  onDownloadExcel,
  exportingMode,
  onDownloadPdf,
  exportingPdf,
}: ExportsViewProps) {
  const csvExports: Array<{
    id: 'cleaned' | 'filtered' | 'product' | 'category' | 'monthly' | 'region';
    title: string;
    description: string;
    rowInfo: string;
  }> = [
    {
      id: 'cleaned',
      title: 'Cleaned Full Dataset (CSV)',
      description: 'Complete validated transaction table after 8-step preprocessing.',
      rowInfo: `${cleanRowsCount.toLocaleString()} rows × 12 cols`,
    },
    {
      id: 'filtered',
      title: 'Filtered Dataset (CSV)',
      description: 'Currently active slice reflecting your Global Filters selection.',
      rowInfo: `${filteredRowsCount.toLocaleString()} rows × 12 cols`,
    },
    {
      id: 'product',
      title: 'Product-Wise Summary (CSV)',
      description: 'Aggregated units, orders, revenue, ASP, and revenue share per SKU.',
      rowInfo: `${analytics.byProduct.length} products`,
    },
    {
      id: 'category',
      title: 'Category-Wise Summary (CSV)',
      description: 'Revenue, orders, units, AOV, avg discount, and share by category.',
      rowInfo: `${analytics.byCategory.length} categories`,
    },
    {
      id: 'monthly',
      title: 'Monthly Sales Trend Summary (CSV)',
      description: 'Chronological monthly revenue, orders, units, AOV, and MoM growth %.',
      rowInfo: `${analytics.byMonth.length} months`,
    },
    {
      id: 'region',
      title: 'Region-Wise Summary (CSV)',
      description: 'Regional revenue, orders, units, AOV, and share percentages.',
      rowInfo: `${analytics.byRegion.length} regions`,
    },
  ];

  const csvCardStyles: Array<{ border: string; icon: string; btn: string }> = [
    {
      border: 'border-t-[3px] border-t-[#16A34A]',
      icon: 'text-[#16A34A]',
      btn: 'border-emerald-200 bg-[#F0FDF4] hover:bg-[#DCFCE7] text-[#15803D]',
    },
    {
      border: 'border-t-[3px] border-t-[#0EA5E9]',
      icon: 'text-[#0284C7]',
      btn: 'border-sky-200 bg-[#F0F9FF] hover:bg-[#E0F2FE] text-[#0369A1]',
    },
    {
      border: 'border-t-[3px] border-t-[#2563EB]',
      icon: 'text-[#2563EB]',
      btn: 'border-blue-200 bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1D4ED8]',
    },
    {
      border: 'border-t-[3px] border-t-[#EAB308]',
      icon: 'text-[#CA8A04]',
      btn: 'border-amber-200 bg-[#FEFCE8] hover:bg-[#FEF9C3] text-[#854D0E]',
    },
    {
      border: 'border-t-[3px] border-t-[#7C3AED]',
      icon: 'text-[#7C3AED]',
      btn: 'border-violet-200 bg-[#F5F3FF] hover:bg-[#EDE9FE] text-[#6D28D9]',
    },
    {
      border: 'border-t-[3px] border-t-[#EF4444]',
      icon: 'text-[#DC2626]',
      btn: 'border-red-200 bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#B91C1C]',
    },
  ];

  return (
    <div className="space-y-6" data-testid="view-exports">
      <section className="rounded-xl border border-red-200 border-t-[3px] border-t-[#EF4444] bg-gradient-to-r from-[#FEF2F2]/75 via-white to-[#FFF7ED]/50 p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="flex items-center gap-2 text-base font-bold text-[#0F2942]">
            <span className="w-8 h-8 rounded-lg bg-[#FEE2E2] text-[#DC2626] flex items-center justify-center shrink-0">
              <FileDown className="w-4 h-4" />
            </span>
            <span>Download Full Analysis &amp; Execution Audit Report (.pdf)</span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Exports a formatted multi-page PDF documenting the uploaded source code operations, raw-to-clean data transformations, executive KPIs, descriptive statistics, embedded Plotly chart snapshots, breakdown tables, and strategic recommendations.
          </p>
        </div>
        <button
          type="button"
          data-testid="export-pdf-report-btn"
          disabled={exportingPdf || filteredRowsCount === 0}
          onClick={onDownloadPdf}
          className="inline-flex items-center gap-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-50 text-white px-5 py-2.5 text-xs font-semibold cursor-pointer shrink-0 shadow-xs transition-colors"
        >
          <FileDown className="w-4 h-4" />
          <span>{exportingPdf ? 'Generating PDF Report...' : 'Download PDF Report (.pdf)'}</span>
        </button>
      </section>

      <section className="rounded-xl border border-blue-100 bg-white p-6 shadow-xs space-y-4">
        <div>
          <h2 className="text-base font-bold text-[#0F2942]">
            Excel Workbook Exports (.xlsx)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Generated dynamically with live Excel formulas (=SUMIF, =COUNTIF, =AVERAGEIF, =ROUND), formatted headers, and multi-sheet analytical summaries.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-blue-200 border-t-[3px] border-t-[#2563EB] bg-[#EFF6FF]/55 p-5 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0F2942]">
                <FileSpreadsheet className="w-5 h-5 text-[#2563EB]" />
                <span>Complete Sales Analysis Workbook (.xlsx)</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                8 worksheets: About, Raw_Data, Clean_Data, formula-driven Analysis (replicating the Excel Dashboard), Product_Analysis, Category_Analysis, Monthly_Analysis, and Summary.
              </p>
            </div>
            <button
              type="button"
              data-testid="export-complete-xlsx-btn"
              disabled={exportingMode !== null || filteredRowsCount === 0}
              onClick={() => onDownloadExcel('complete')}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 text-white px-4 py-2.5 text-xs font-semibold cursor-pointer shadow-xs transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>
                {exportingMode === 'complete'
                  ? 'Generating Complete Workbook...'
                  : 'Download Complete Workbook (.xlsx)'}
              </span>
            </button>
          </div>

          <div className="rounded-xl border border-sky-200 border-t-[3px] border-t-[#0EA5E9] bg-[#F0F9FF]/65 p-5 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0F2942]">
                <FileSpreadsheet className="w-5 h-5 text-[#0284C7]" />
                <span>Executive Summary Report Workbook (.xlsx)</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                4 focused worksheets: Executive_Summary KPIs, Category_Summary, Product_Summary, and Insights_And_Cleaning recommendations.
              </p>
            </div>
            <button
              type="button"
              data-testid="export-summary-xlsx-btn"
              disabled={exportingMode !== null || filteredRowsCount === 0}
              onClick={() => onDownloadExcel('summary')}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] disabled:opacity-50 text-white px-4 py-2.5 text-xs font-semibold cursor-pointer shadow-xs transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>
                {exportingMode === 'summary'
                  ? 'Generating Summary Workbook...'
                  : 'Download Summary Report (.xlsx)'}
              </span>
            </button>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-blue-100 bg-white p-6 shadow-xs space-y-4">
        <div>
          <h2 className="text-base font-bold text-[#0F2942]">
            CSV Dataset &amp; Aggregation Exports
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Instant UTF-8 CSV downloads computed directly from active records.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {csvExports.map((item, idx) => {
            const style = csvCardStyles[idx % csvCardStyles.length];
            return (
              <div
                key={item.id}
                className={`rounded-xl border border-blue-100 ${style.border} p-4 flex flex-col justify-between gap-3 bg-white shadow-xs`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F2942]">
                      <FileText className={`w-4 h-4 ${style.icon}`} />
                      {item.title}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{item.description}</p>
                  <p className="text-[11px] font-medium text-slate-500 tabular-nums">{item.rowInfo}</p>
                </div>
                <button
                  type="button"
                  data-testid={`export-csv-${item.id}`}
                  onClick={() => onDownloadCsv(item.id)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer transition-colors ${style.btn}`}
                >
                  <Download className="w-3.5 h-3.5" />
                  Download CSV
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
