import { CheckSquare, Compass } from 'lucide-react';
import type { AutomatedInsightsResult } from '../../types/analytics';

interface InsightsViewProps {
  insights: AutomatedInsightsResult;
}

const FINDING_THEMES = [
  { card: 'border-blue-100 bg-[#EFF6FF]/65', title: 'text-[#1D4ED8]' },
  { card: 'border-sky-100 bg-[#F0F9FF]/75', title: 'text-[#0284C7]' },
  { card: 'border-emerald-100 bg-[#F0FDF4]/75', title: 'text-[#15803D]' },
  { card: 'border-amber-200 bg-[#FEFCE8]/75', title: 'text-[#A16207]' },
];

const REC_THEMES = [
  { card: 'border-blue-100 border-t-[3px] border-t-[#2563EB]', area: 'text-[#2563EB]' },
  { card: 'border-emerald-100 border-t-[3px] border-t-[#16A34A]', area: 'text-[#16A34A]' },
  { card: 'border-amber-200 border-t-[3px] border-t-[#EAB308]', area: 'text-[#A16207]' },
  { card: 'border-red-100 border-t-[3px] border-t-[#EF4444]', area: 'text-[#DC2626]' },
  { card: 'border-violet-100 border-t-[3px] border-t-[#7C3AED]', area: 'text-[#7C3AED]' },
];

export function InsightsView({ insights }: InsightsViewProps) {
  return (
    <div className="space-y-6" data-testid="view-insights">
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <section className="rounded-xl border border-blue-100 border-t-[3px] border-t-[#0EA5E9] bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5 border-b border-blue-50 pb-3">
            <span className="w-8 h-8 rounded-lg bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center shrink-0">
              <CheckSquare className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-base font-bold text-[#0F2942]">
                Observed Analytical Findings
              </h2>
              <p className="text-xs text-slate-500">
                Facts measured directly from the active cleaned transactions.
              </p>
            </div>
          </div>
          <div className="space-y-3">
            {insights.findings.map((f, idx) => {
              const theme = FINDING_THEMES[idx % FINDING_THEMES.length];
              return (
                <article
                  key={f.title}
                  className={`rounded-lg border p-4 space-y-1.5 ${theme.card}`}
                >
                  <div className={`text-xs font-bold ${theme.title}`}>
                    Finding {idx + 1}: {f.title}
                  </div>
                  <p className="text-sm font-medium text-[#0F2942]">{f.observation}</p>
                  <p className="text-xs text-slate-600 leading-relaxed">{f.evidence}</p>
                </article>
              );
            })}
          </div>
        </section>

        <section className="rounded-xl border border-blue-100 border-t-[3px] border-t-[#16A34A] bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5 border-b border-blue-50 pb-3">
            <span className="w-8 h-8 rounded-lg bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center shrink-0">
              <Compass className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-base font-bold text-[#0F2942]">
                Actionable Business Recommendations
              </h2>
              <p className="text-xs text-slate-500">
                Suggested actions derived from performance gaps and seasonality.
              </p>
            </div>
          </div>
          <div className="space-y-3">
            {insights.recommendations.map((rec, idx) => {
              const theme = REC_THEMES[idx % REC_THEMES.length];
              return (
                <article
                  key={rec.area}
                  className={`rounded-lg border bg-white p-4 space-y-1.5 shadow-xs ${theme.card}`}
                >
                  <div className={`text-xs font-bold uppercase tracking-wider ${theme.area}`}>
                    {rec.area}
                  </div>
                  <p className="text-sm font-semibold text-[#0F2942]">{rec.action}</p>
                  <p className="text-xs text-slate-600 leading-relaxed">{rec.rationale}</p>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
