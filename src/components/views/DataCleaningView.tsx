import { useMemo, useState } from 'react';
import { Play, Download, Search, CheckCircle2 } from 'lucide-react';
import { KpiCard } from '../KpiCard';
import { PlotlyChart } from '../PlotlyChart';
import { formatINR } from '../../lib/analyticsEngine';
import type { CleaningResult, CleanSalesRecord } from '../../types/analytics';

interface DataCleaningViewProps {
  cleaningResult: CleaningResult | null;
  activeCleanRows: CleanSalesRecord[];
  onRunPipelineAndActivate: () => void;
  onDownloadCleanCsv: () => void;
  pipelineActivated: boolean;
}

export function DataCleaningView({
  cleaningResult,
  activeCleanRows,
  onRunPipelineAndActivate,
  onDownloadCleanCsv,
  pipelineActivated,
}: DataCleaningViewProps) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const filteredPreview = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return activeCleanRows;
    return activeCleanRows.filter(
      (r) =>
        r.Order_ID.toLowerCase().includes(q) ||
        r.Product.toLowerCase().includes(q) ||
        r.Category.toLowerCase().includes(q) ||
        r.Region.toLowerCase().includes(q) ||
        r.Customer_ID.toLowerCase().includes(q)
    );
  }, [activeCleanRows, search]);

  const totalPages = Math.max(1, Math.ceil(filteredPreview.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filteredPreview.slice((safePage - 1) * pageSize, safePage * pageSize);

  if (!cleaningResult) {
    return (
      <div className="rounded-xl border border-blue-100 bg-white p-6 text-sm text-slate-600">
        No raw dataset loaded yet. Upload or load the default raw CSV under Project Info &amp; Files to run the 8-step cleaning pipeline.
      </div>
    );
  }

  const { inspection, cleaningLog, beforeAfterExamples } = cleaningResult;

  return (
    <div className="space-y-6" data-testid="view-cleaning">
      <section className="rounded-xl border border-blue-100 border-t-[3px] border-t-[#16A34A] bg-white p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-[#0F2942]">
            8-Step Raw-to-Clean Data Preprocessing Pipeline
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Reproduces Chapter IV cleaning rules identically to the Python notebook without altering the raw source file.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            data-testid="run-cleaning-pipeline-btn"
            onClick={onRunPipelineAndActivate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-4 py-2 text-xs font-semibold cursor-pointer shadow-xs transition-colors"
          >
            {pipelineActivated ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Pipeline Dataset Active</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                <span>Run Cleaning Pipeline &amp; Activate</span>
              </>
            )}
          </button>
          <button
            type="button"
            data-testid="download-clean-csv-btn"
            onClick={onDownloadCleanCsv}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white px-3.5 py-2 text-xs font-semibold cursor-pointer shadow-xs transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Download Cleaned CSV</span>
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          accent="blue"
          testId="clean-kpi-raw"
          label="Raw Dataset Rows"
          value={inspection.rawRows.toLocaleString()}
          sublabel={`${inspection.rawCols} columns · ${inspection.rawDuplicates} exact duplicates`}
        />
        <KpiCard
          accent="red"
          testId="clean-kpi-removed"
          label="Rows Removed"
          value={String(cleaningResult.rowsRemoved)}
          sublabel="Duplicates + missing/non-positive qty"
        />
        <KpiCard
          accent="yellow"
          testId="clean-kpi-corrected"
          label="Values Standardised / Filled"
          value={String(cleaningResult.totalValuesCorrected)}
          sublabel={`${cleaningResult.missingValuesBefore} blanks before → ${cleaningResult.missingValuesAfter} after`}
        />
        <KpiCard
          accent="green"
          testId="clean-kpi-final"
          label="Final Clean Rows"
          value={cleaningResult.cleanRows.length.toLocaleString()}
          sublabel="12 columns (with Month derived)"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <PlotlyChart
          title="Raw Dataset: Inconsistent Category Labels Found"
          subtitle={`${inspection.distinctCategoryLabels} distinct raw labels reduced to 6 canonical categories`}
          exportFilename="cleaning_raw_category_labels"
          height={360}
          data={[
            {
              type: 'bar',
              orientation: 'h',
              y: inspection.categoryValueCounts.slice(0, 12).reverse().map((c) => c.label),
              x: inspection.categoryValueCounts.slice(0, 12).reverse().map((c) => c.count),
              marker: { color: '#0EA5E9' },
              hovertemplate: '<b>%{y}</b><br>Raw Rows: %{x}<extra></extra>',
            },
          ]}
          layout={{
            margin: { t: 20, r: 24, b: 44, l: 170 },
            xaxis: { title: { text: 'Row Count in Raw CSV' } },
          }}
        />

        <PlotlyChart
          title="Raw Dataset: Inconsistent Payment Labels & Missing Values"
          subtitle={`${inspection.distinctPaymentLabels} raw payment labels standardised to 5 channels`}
          exportFilename="cleaning_raw_payment_labels"
          height={360}
          data={[
            {
              type: 'bar',
              orientation: 'h',
              y: [...inspection.paymentValueCounts].reverse().map((p) => p.label),
              x: [...inspection.paymentValueCounts].reverse().map((p) => p.count),
              marker: { color: '#EAB308' },
              hovertemplate: '<b>%{y}</b><br>Raw Rows: %{x}<extra></extra>',
            },
          ]}
          layout={{
            margin: { t: 20, r: 24, b: 44, l: 150 },
            xaxis: { title: { text: 'Row Count in Raw CSV' } },
          }}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <section className="xl:col-span-2 rounded-xl border border-blue-100 bg-white p-5 shadow-xs">
          <h3 className="text-[15px] font-semibold text-[#0F2942] mb-1">
            8-Step Data Cleaning Log
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Sequential audit trail of every row removed, imputed, or normalised.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse" data-testid="cleaning-log-table">
              <thead>
                <tr className="border-b border-blue-200 bg-[#EFF6FF] text-xs uppercase text-[#1E3A8A]">
                  <th className="py-2.5 px-3 text-left">Step</th>
                  <th className="py-2.5 px-3 text-left">Cleaning Operation</th>
                  <th className="py-2.5 px-3 text-right">Rows Affected</th>
                  <th className="py-2.5 px-3 text-left">Analytical Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-50">
                {cleaningLog.map((s) => (
                  <tr key={s.stepNumber} className="hover:bg-[#F0F7FF]/70">
                    <td className="py-2.5 px-3 font-bold text-[#2563EB] tabular-nums">
                      #{s.stepNumber}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-[#0F2942]">{s.step}</td>
                    <td className="py-2.5 px-3 text-right font-semibold text-[#16A34A] tabular-nums">
                      {s.rowsAffected}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-slate-600">{s.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-xl border border-blue-100 bg-white p-5 shadow-xs">
          <h3 className="text-[15px] font-semibold text-[#0F2942] mb-1">
            Before &amp; After Examples
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Representative records transformed during the pipeline run.
          </p>
          <div className="space-y-2.5">
            {beforeAfterExamples.map((ex, i) => (
              <div
                key={`${ex.orderId}-${ex.field}-${i}`}
                className="rounded-lg border border-blue-100 bg-[#F8FAFC] p-3 text-xs space-y-1.5"
              >
                <div className="flex justify-between font-semibold text-[#0F2942]">
                  <span>{ex.orderId}</span>
                  <span className="text-[#2563EB]">{ex.field}</span>
                </div>
                <div className="rounded bg-[#FEF2F2] px-2 py-1 text-[#DC2626] font-mono text-[11px]">
                  Before: {ex.before}
                </div>
                <div className="rounded bg-[#F0FDF4] px-2 py-1 text-[#16A34A] font-mono text-[11px]">
                  After: {ex.after}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="rounded-xl border border-blue-100 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-[15px] font-semibold text-[#0F2942]">
              Cleaned Dataset Preview
            </h3>
            <p className="text-xs text-slate-500">
              Showing {filteredPreview.length} validated records (sorted chronologically).
            </p>
          </div>
          <label className="relative flex items-center">
            <Search className="w-3.5 h-3.5 text-[#2563EB] absolute left-2.5 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search Order ID, product, customer..."
              className="pl-8 pr-3 py-1.5 rounded-lg border border-blue-200 bg-[#F8FAFC] text-xs text-slate-800 w-60 focus:border-[#2563EB]"
            />
          </label>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-blue-200 bg-[#EFF6FF] uppercase text-[#1E3A8A]">
                <th className="py-2 px-2.5 text-left">Order_ID</th>
                <th className="py-2 px-2.5 text-left">Order_Date</th>
                <th className="py-2 px-2.5 text-left">Customer</th>
                <th className="py-2 px-2.5 text-left">Region</th>
                <th className="py-2 px-2.5 text-left">Category</th>
                <th className="py-2 px-2.5 text-left">Product</th>
                <th className="py-2 px-2.5 text-right">Qty</th>
                <th className="py-2 px-2.5 text-right">Unit Price</th>
                <th className="py-2 px-2.5 text-right">Disc</th>
                <th className="py-2 px-2.5 text-left">Payment</th>
                <th className="py-2 px-2.5 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-50 tabular-nums">
              {pageRows.map((r) => (
                <tr key={r.Order_ID} className="hover:bg-[#F0F7FF]/70">
                  <td className="py-2 px-2.5 font-mono font-medium text-[#1D4ED8]">{r.Order_ID}</td>
                  <td className="py-2 px-2.5">{r.Order_Date}</td>
                  <td className="py-2 px-2.5 font-mono">{r.Customer_ID}</td>
                  <td className="py-2 px-2.5">{r.Region}</td>
                  <td className="py-2 px-2.5">{r.Category}</td>
                  <td className="py-2 px-2.5">{r.Product}</td>
                  <td className="py-2 px-2.5 text-right">{r.Quantity}</td>
                  <td className="py-2 px-2.5 text-right">{formatINR(r.Unit_Price)}</td>
                  <td className="py-2 px-2.5 text-right">{Math.round(r.Discount * 100)}%</td>
                  <td className="py-2 px-2.5">{r.Payment_Method}</td>
                  <td className="py-2 px-2.5 text-right font-semibold text-[#15803D]">{formatINR(r.Revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-600 pt-2 border-t border-blue-50">
          <span className="tabular-nums font-medium text-[#1E3A8A]">
            Page {safePage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-md border border-blue-200 bg-[#F0F9FF] text-[#0369A1] hover:bg-[#E0F2FE] px-2.5 py-1 disabled:opacity-40 cursor-pointer font-medium"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-md border border-blue-200 bg-[#F0F9FF] text-[#0369A1] hover:bg-[#E0F2FE] px-2.5 py-1 disabled:opacity-40 cursor-pointer font-medium"
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
