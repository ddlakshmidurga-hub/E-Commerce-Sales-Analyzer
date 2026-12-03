import {
  IndianRupee,
  ShoppingCart,
  PackageCheck,
  TrendingUp,
  Tag,
  Users,
  Layers,
  Receipt,
  FileCode2,
  FileDown,
} from 'lucide-react';
import { KpiCard } from '../KpiCard';
import { CHART_PALETTE, PlotlyChart } from '../PlotlyChart';
import { formatINR } from '../../lib/analyticsEngine';
import type {
  AnalyticsSummary,
  AutomatedInsightsResult,
  CleaningResult,
  SourceCodeAnalysis,
} from '../../types/analytics';

interface OverviewViewProps {
  analytics: AnalyticsSummary;
  insights: AutomatedInsightsResult;
  sourceAnalysis?: SourceCodeAnalysis | null;
  cleaningResult?: CleaningResult | null;
  onOpenCodeAudit?: () => void;
  onDownloadPdf?: () => void;
}

export function OverviewView({
  analytics,
  insights,
  sourceAnalysis,
  cleaningResult,
  onOpenCodeAudit,
  onDownloadPdf,
}: OverviewViewProps) {
  const { kpis, revenueStats, quantityStats, byCategory, byMonth, byRegion, byPayment, top10Products } =
    analytics;
  const h2Delta =
    kpis.h2VsH1GrowthPct !== null
      ? `${kpis.h2VsH1GrowthPct >= 0 ? '+' : ''}${kpis.h2VsH1GrowthPct}% H2/H1`
      : undefined;

  return (
    <div className="space-y-6" data-testid="view-overview">
      {/* Analyzed Input Summary Strip */}
      {(sourceAnalysis || cleaningResult) && (
        <section className="rounded-xl border border-sky-200 bg-gradient-to-r from-white via-[#F0F9FF] to-[#EFF6FF] px-5 py-3.5 shadow-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center shrink-0">
              <FileCode2 className="w-4 h-4" />
            </span>
            <div className="text-xs text-slate-700 min-w-0">
              <span className="font-semibold text-[#0F2942]">Execution Context:</span>{' '}
              {sourceAnalysis
                ? `${sourceAnalysis.fileName} (${sourceAnalysis.operations.length} operations extracted)`
                : 'Built-in analysis rules'}
              {cleaningResult &&
                ` · Raw ${cleaningResult.inspection.rawRows.toLocaleString()} → ${cleaningResult.cleanRows.length.toLocaleString()} clean rows (${cleaningResult.rowsRemoved} removed, ${cleaningResult.totalValuesCorrected} fixed)`}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onOpenCodeAudit && (
              <button
                type="button"
                onClick={onOpenCodeAudit}
                className="rounded-md border border-blue-200 bg-white hover:bg-[#EFF6FF] px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] cursor-pointer"
              >
                Inspect Code Audit
              </button>
            )}
            {onDownloadPdf && (
              <button
                type="button"
                onClick={onDownloadPdf}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#DC2626] hover:bg-[#B91C1C] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5" />
                Download PDF
              </button>
            )}
          </div>
        </section>
      )}

      {/* 8 Core KPI Cards with Multi-Color Accents */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          testId="kpi-total-revenue"
          label="Total Revenue"
          value={formatINR(kpis.totalRevenue)}
          sublabel={`${kpis.dateMin || 'N/A'} – ${kpis.dateMax || 'N/A'}`}
          deltaText={h2Delta}
          deltaPositive={kpis.h2VsH1GrowthPct !== null ? kpis.h2VsH1GrowthPct >= 0 : null}
          icon={<IndianRupee className="w-4 h-4" />}
          accent="blue"
        />
        <KpiCard
          testId="kpi-total-orders"
          label="Total Orders"
          value={kpis.totalOrders.toLocaleString()}
          sublabel="Validated order records"
          icon={<ShoppingCart className="w-4 h-4" />}
          accent="lightblue"
        />
        <KpiCard
          testId="kpi-total-units"
          label="Units Sold"
          value={kpis.totalUnits.toLocaleString()}
          sublabel={`Mean ${quantityStats.mean} units / order`}
          icon={<PackageCheck className="w-4 h-4" />}
          accent="green"
        />
        <KpiCard
          testId="kpi-aov"
          label="Average Order Value"
          value={formatINR(kpis.avgOrderValue)}
          sublabel={`Median ${formatINR(revenueStats.median)}`}
          icon={<TrendingUp className="w-4 h-4" />}
          accent="yellow"
        />
        <KpiCard
          testId="kpi-asp"
          label="Average Selling Price"
          value={formatINR(kpis.avgSellingPrice)}
          sublabel={`List unit avg ${formatINR(kpis.avgUnitListPrice)}`}
          icon={<Tag className="w-4 h-4" />}
          accent="red"
        />
        <KpiCard
          testId="kpi-customers"
          label="Total Customers"
          value={kpis.uniqueCustomers.toLocaleString()}
          sublabel="Distinct Customer_ID accounts"
          icon={<Users className="w-4 h-4" />}
          accent="purple"
        />
        <KpiCard
          testId="kpi-categories"
          label="Product Categories"
          value={String(kpis.totalCategories)}
          sublabel={`${kpis.totalProducts} distinct products`}
          icon={<Layers className="w-4 h-4" />}
          accent="teal"
        />
        <KpiCard
          testId="kpi-transactions"
          label="Sales Transactions"
          value={kpis.totalOrders.toLocaleString()}
          sublabel={`Avg discount ${kpis.avgDiscountPct}%`}
          icon={<Receipt className="w-4 h-4" />}
          accent="orange"
        />
      </div>

      {/* Period Comparison Strip (H1 vs H2 + Peak/Trough) */}
      <section className="rounded-xl border border-blue-100 bg-white p-5 shadow-xs grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="rounded-lg bg-[#EFF6FF] p-3">
          <div className="text-xs font-medium text-[#1D4ED8]">H1 Revenue (Jan–Jun)</div>
          <div className="text-lg font-bold text-[#0F2942] tabular-nums mt-0.5">
            {formatINR(kpis.h1Revenue)}
          </div>
        </div>
        <div className="rounded-lg bg-[#F0F9FF] p-3">
          <div className="text-xs font-medium text-[#0284C7]">H2 Revenue (Jul–Dec)</div>
          <div className="text-lg font-bold text-[#0C4A6E] tabular-nums mt-0.5">
            {formatINR(kpis.h2Revenue)}
          </div>
        </div>
        <div className="rounded-lg bg-[#F0FDF4] p-3">
          <div className="text-xs font-medium text-[#16A34A]">Peak Revenue Month</div>
          <div className="text-lg font-bold text-[#14532D] tabular-nums mt-0.5">
            {analytics.bestMonth ? `${analytics.bestMonth.label} (${formatINR(analytics.bestMonth.revenue, 0)})` : 'N/A'}
          </div>
        </div>
        <div className="rounded-lg bg-[#FEF2F2] p-3">
          <div className="text-xs font-medium text-[#DC2626]">Lowest Revenue Month</div>
          <div className="text-lg font-bold text-[#7F1D1D] tabular-nums mt-0.5">
            {analytics.worstMonth ? `${analytics.worstMonth.label} (${formatINR(analytics.worstMonth.revenue, 0)})` : 'N/A'}
          </div>
        </div>
      </section>

      {/* Primary Overview Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <PlotlyChart
          testId="chart-overview-monthly"
          title="Monthly Sales Revenue Trend"
          subtitle="Chronological trajectory highlighting Q4 festive surge"
          exportFilename="overview_monthly_revenue_trend"
          data={[
            {
              type: 'scatter',
              mode: 'lines+markers',
              fill: 'tozeroy',
              fillcolor: 'rgba(14, 165, 233, 0.12)',
              x: byMonth.map((m) => m.label),
              y: byMonth.map((m) => m.revenue),
              line: { color: '#2563EB', width: 3 },
              marker: {
                color: byMonth.map((m) =>
                  analytics.bestMonth?.key === m.key
                    ? '#16A34A'
                    : analytics.worstMonth?.key === m.key
                      ? '#EF4444'
                      : '#EAB308'
                ),
                size: 9,
                line: { color: '#FFFFFF', width: 1.5 },
              },
              hovertemplate: '<b>%{x}</b><br>Revenue: Rs. %{y:,.2f}<extra></extra>',
            },
          ]}
          layout={{
            yaxis: { title: { text: 'Revenue (Rs.)' }, tickprefix: 'Rs. ' },
          }}
        />

        <PlotlyChart
          testId="chart-overview-category"
          title="Total Revenue by Product Category"
          subtitle="Category contribution ranked from highest to lowest net revenue"
          exportFilename="overview_revenue_by_category"
          data={[
            {
              type: 'bar',
              x: byCategory.map((c) => c.key),
              y: byCategory.map((c) => c.revenue),
              marker: { color: byCategory.map((_, i) => CHART_PALETTE[i % CHART_PALETTE.length]) },
              text: byCategory.map((c) => `${c.revenueSharePct}%`),
              textposition: 'outside',
              hovertemplate: '<b>%{x}</b><br>Revenue: Rs. %{y:,.2f}<extra></extra>',
            },
          ]}
          layout={{
            yaxis: { title: { text: 'Revenue (Rs.)' }, tickprefix: 'Rs. ' },
            margin: { t: 28, r: 20, b: 64, l: 68 },
          }}
        />

        <PlotlyChart
          testId="chart-overview-top-products"
          title="Top 10 Revenue-Generating Products"
          subtitle="Highest-earning SKUs across the cleaned order dataset"
          exportFilename="overview_top10_products"
          data={[
            {
              type: 'bar',
              orientation: 'h',
              y: [...top10Products].reverse().map((p) => p.key),
              x: [...top10Products].reverse().map((p) => p.revenue),
              marker: {
                color: [...top10Products]
                  .reverse()
                  .map((_, i) => ['#0EA5E9', '#2563EB', '#16A34A', '#EAB308', '#EF4444'][i % 5]),
              },
              hovertemplate: '<b>%{y}</b><br>Revenue: Rs. %{x:,.2f}<extra></extra>',
            },
          ]}
          layout={{
            margin: { t: 20, r: 24, b: 44, l: 135 },
            xaxis: { title: { text: 'Revenue (Rs.)' } },
          }}
        />

        <PlotlyChart
          testId="chart-overview-region-payment"
          title="Regional Revenue Breakdown"
          subtitle="Revenue share across geographical regions"
          exportFilename="overview_region_revenue"
          data={[
            {
              type: 'pie',
              hole: 0.52,
              labels: byRegion.map((r) => r.key),
              values: byRegion.map((r) => r.revenue),
              marker: { colors: CHART_PALETTE },
              textinfo: 'label+percent',
              hovertemplate: '<b>%{label}</b><br>Revenue: Rs. %{value:,.2f} (%{percent})<extra></extra>',
            },
          ]}
          layout={{
            showlegend: true,
            margin: { t: 24, r: 20, b: 24, l: 20 },
          }}
        />
      </div>

      {/* Descriptive Statistics & Key Executive Findings */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <section className="rounded-xl border border-blue-100 bg-white p-5 shadow-xs">
          <h3 className="text-[15px] font-semibold text-[#0F2942] mb-1">
            Descriptive Statistics (Notebook &amp; Report Parity)
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Measures of central tendency and spread across {kpis.totalOrders.toLocaleString()} orders.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-blue-100 bg-[#EFF6FF] text-left text-xs uppercase text-[#1D4ED8]">
                  <th className="py-2 px-3">Statistic</th>
                  <th className="py-2 px-3 text-right">Order Revenue (Rs.)</th>
                  <th className="py-2 px-3 text-right">Order Quantity (Units)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                <tr>
                  <td className="py-2 px-3 font-medium text-slate-700">Mean</td>
                  <td className="py-2 px-3 text-right">{formatINR(revenueStats.mean)}</td>
                  <td className="py-2 px-3 text-right">{quantityStats.mean.toFixed(2)}</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-medium text-slate-700">Median</td>
                  <td className="py-2 px-3 text-right">{formatINR(revenueStats.median)}</td>
                  <td className="py-2 px-3 text-right">{quantityStats.median.toFixed(1)}</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-medium text-slate-700">Mode</td>
                  <td className="py-2 px-3 text-right">
                    {formatINR(revenueStats.mode)} ({revenueStats.modeCount} orders)
                  </td>
                  <td className="py-2 px-3 text-right">
                    {quantityStats.mode} ({quantityStats.modeCount} orders)
                  </td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-medium text-slate-700">Minimum</td>
                  <td className="py-2 px-3 text-right">{formatINR(revenueStats.min)}</td>
                  <td className="py-2 px-3 text-right">{quantityStats.min}</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-medium text-slate-700">Maximum</td>
                  <td className="py-2 px-3 text-right">{formatINR(revenueStats.max)}</td>
                  <td className="py-2 px-3 text-right">{quantityStats.max}</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-medium text-slate-700">Std. Deviation</td>
                  <td className="py-2 px-3 text-right">{formatINR(revenueStats.std)}</td>
                  <td className="py-2 px-3 text-right">{quantityStats.std.toFixed(2)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          {byPayment[0] && (
            <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-600">
              Leading checkout method: <strong className="text-[#16A34A]">{byPayment[0].key}</strong> with{' '}
              <strong className="tabular-nums">{byPayment[0].orders}</strong> orders ({byPayment[0].orderSharePct}%).
            </div>
          )}
        </section>

        <section className="rounded-xl border border-blue-100 bg-white p-5 shadow-xs">
          <h3 className="text-[15px] font-semibold text-[#0F2942] mb-1">Key Analytical Highlights</h3>
          <p className="text-xs text-slate-500 mb-4">
            Dynamically computed from active dataset records.
          </p>
          <ul className="space-y-3">
            {insights.findings.slice(0, 4).map((f, idx) => {
              const accents = [
                'bg-[#EFF6FF] border-blue-200 text-[#1D4ED8]',
                'bg-[#F0FDF4] border-emerald-200 text-[#15803D]',
                'bg-[#FEFCE8] border-amber-200 text-[#A16207]',
                'bg-[#F0F9FF] border-sky-200 text-[#0369A1]',
              ];
              const style = accents[idx % accents.length];
              return (
                <li key={f.title} className={`rounded-lg border p-3 ${style.split(' ').slice(0, 2).join(' ')}`}>
                  <div className={`text-xs font-bold ${style.split(' ')[2]}`}>{f.title}</div>
                  <div className="text-xs text-slate-800 mt-0.5">{f.observation}</div>
                  <div className="text-[11px] text-slate-600 mt-1">{f.evidence}</div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
