import { RefreshCw, CheckCircle2, AlertTriangle } from 'lucide-react';
import { KpiCard } from '../KpiCard';
import type { ValidationRow } from '../../types/analytics';

interface ValidationViewProps {
  rows: ValidationRow[];
  activeFilterCount: number;
  lastValidatedAt: string;
  onRerunValidation: () => void;
  onResetFilters: () => void;
}

function fmtCell(val: number | string, metric: string): string {
  if (typeof val === 'string') return val;
  if (
    metric.includes('Revenue') ||
    metric.includes('Value') ||
    metric.includes('Product')
  ) {
    return `Rs. ${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  return val.toLocaleString('en-US');
}

export function ValidationView({
  rows,
  activeFilterCount,
  lastValidatedAt,
  onRerunValidation,
  onResetFilters,
}: ValidationViewProps) {
  const matchCount = rows.filter((r) => r.status === 'MATCH').length;
  const diffCount = rows.filter((r) => r.status === 'DIFF').length;

  return (
    <div className="space-y-6" data-testid="view-validation">
      <section className="rounded-xl border border-blue-100 border-t-[3px] border-t-[#16A34A] bg-white p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-[#0F2942]">
            Cross-Source Data Validation &amp; Audit Matrix
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Live verification comparing Active Dashboard Calculations vs. Clean CSV vs. Raw→Clean Pipeline vs. Notebook/Excel Reference (results_35a5e81b.json).
          </p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={onResetFilters}
              className="rounded-lg border border-amber-300 bg-[#FEF9C3] text-[#713F12] px-3 py-1.5 text-xs font-semibold cursor-pointer hover:bg-[#FEF08A]"
            >
              Reset {activeFilterCount} Active Filter(s) to Compare Full Dataset
            </button>
          )}
          <button
            type="button"
            data-testid="rerun-validation-btn"
            onClick={onRerunValidation}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-3.5 py-2 text-xs font-semibold cursor-pointer shadow-xs transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Re-run Validation
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          accent="blue"
          label="Total Checks Run"
          value={String(rows.length)}
          sublabel="Across Overall, Category, Time & Product"
        />
        <KpiCard
          accent="green"
          testId="validation-match-count"
          label="Exact Matches"
          value={String(matchCount)}
          sublabel="Within 0.05 tolerance"
        />
        <KpiCard
          accent="red"
          testId="validation-diff-count"
          label="Discrepancies Found"
          value={String(diffCount)}
          sublabel={diffCount === 0 ? 'Zero unexplained variance' : 'Inspect DIFF rows below'}
        />
        <KpiCard
          accent="yellow"
          label="Last Verified"
          value={lastValidatedAt}
          sublabel={activeFilterCount > 0 ? 'Filtered slice active' : 'Full unfiltered dataset'}
        />
      </div>

      <section className="rounded-xl border border-blue-100 bg-white p-5 shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse" data-testid="validation-table">
            <thead>
              <tr className="border-b border-blue-200 bg-[#EFF6FF] text-xs uppercase text-[#1E3A8A]">
                <th className="py-2.5 px-3 text-left">Metric</th>
                <th className="py-2.5 px-3 text-left">Group</th>
                <th className="py-2.5 px-3 text-right">Live App</th>
                <th className="py-2.5 px-3 text-right">Clean CSV</th>
                <th className="py-2.5 px-3 text-right">Raw→Clean Pipeline</th>
                <th className="py-2.5 px-3 text-right">Notebook / Excel Ref</th>
                <th className="py-2.5 px-3 text-center">Status</th>
                <th className="py-2.5 px-3 text-left">Audit Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-50 tabular-nums">
              {rows.map((r) => (
                <tr key={r.metric} className="hover:bg-[#F0F7FF]/70">
                  <td className="py-2.5 px-3 font-medium text-[#0F2942]">{r.metric}</td>
                  <td className="py-2.5 px-3 text-xs text-slate-500">{r.group}</td>
                  <td className="py-2.5 px-3 text-right font-semibold text-[#1D4ED8]">{fmtCell(r.appValue, r.metric)}</td>
                  <td className="py-2.5 px-3 text-right">{fmtCell(r.cleanCsvValue, r.metric)}</td>
                  <td className="py-2.5 px-3 text-right">{fmtCell(r.pipelineValue, r.metric)}</td>
                  <td className="py-2.5 px-3 text-right">{fmtCell(r.referenceValue, r.metric)}</td>
                  <td className="py-2.5 px-3 text-center">
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-bold ${
                        r.status === 'MATCH' ? 'text-[#16A34A]' : 'text-[#DC2626]'
                      }`}
                    >
                      {r.status === 'MATCH' ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      )}
                      {r.status}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-xs text-slate-600">{r.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
