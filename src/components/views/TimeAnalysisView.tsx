import { KpiCard } from '../KpiCard';
import { PlotlyChart } from '../PlotlyChart';
import { formatINR } from '../../lib/analyticsEngine';
import type { AnalyticsSummary } from '../../types/analytics';

interface TimeAnalysisViewProps {
  analytics: AnalyticsSummary;
}

export function TimeAnalysisView({ analytics }: TimeAnalysisViewProps) {
  const { byMonth, byDaily, byQuarter, byYear, bestMonth, worstMonth, kpis, octNovSharePct } =
    analytics;

  return (
    <div className="space-y-6" data-testid="view-time">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Highest Revenue Month"
          value={bestMonth ? bestMonth.label : 'N/A'}
          sublabel={bestMonth ? `${formatINR(bestMonth.revenue)} (${bestMonth.orders} orders)` : undefined}
          accent="green"
        />
        <KpiCard
          label="Lowest Revenue Month"
          value={worstMonth ? worstMonth.label : 'N/A'}
          sublabel={
            worstMonth ? `${formatINR(worstMonth.revenue)} (${worstMonth.orders} orders)` : undefined
          }
          accent="red"
        />
        <KpiCard
          label="H2 vs. H1 Sales Growth"
          value={kpis.h2VsH1GrowthPct !== null ? `${kpis.h2VsH1GrowthPct >= 0 ? '+' : ''}${kpis.h2VsH1GrowthPct}%` : 'N/A'}
          sublabel={`H1 ${formatINR(kpis.h1Revenue, 0)} → H2 ${formatINR(kpis.h2Revenue, 0)}`}
          deltaPositive={kpis.h2VsH1GrowthPct !== null ? kpis.h2VsH1GrowthPct >= 0 : null}
          accent="blue"
        />
        <KpiCard
          label="Oct–Nov Festive Share"
          value={`${octNovSharePct.toFixed(2)}%`}
          sublabel="Combined share of annual revenue"
          accent="yellow"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <PlotlyChart
          title="1. Monthly Revenue Trend"
          subtitle="Chronological monthly revenue across active period"
          exportFilename="time_monthly_revenue_trend"
          data={[
            {
              type: 'scatter',
              mode: 'lines+markers+text',
              x: byMonth.map((m) => m.label),
              y: byMonth.map((m) => m.revenue),
              text: byMonth.map((m) => `${(m.revenue / 1000).toFixed(1)}K`),
              textposition: 'top center',
              line: { color: '#2563EB', width: 3 },
              marker: {
                color: byMonth.map((m) =>
                  bestMonth?.key === m.key
                    ? '#16A34A'
                    : worstMonth?.key === m.key
                      ? '#EF4444'
                      : '#0EA5E9'
                ),
                size: 9,
                line: { color: '#FFFFFF', width: 1.5 },
              },
              hovertemplate: '<b>%{x}</b><br>Revenue: Rs. %{y:,.2f}<extra></extra>',
            },
          ]}
          layout={{
            yaxis: { title: { text: 'Revenue (Rs.)' } },
          }}
        />

        <PlotlyChart
          title="2. Daily Sales Trend"
          subtitle="Day-by-day revenue profile across transaction dates"
          exportFilename="time_daily_sales_trend"
          data={[
            {
              type: 'scatter',
              mode: 'lines',
              fill: 'tozeroy',
              x: byDaily.map((d) => d.date),
              y: byDaily.map((d) => d.revenue),
              line: { color: '#0EA5E9', width: 2 },
              fillcolor: 'rgba(14, 165, 233, 0.18)',
              hovertemplate: '<b>%{x}</b><br>Revenue: Rs. %{y:,.2f}<extra></extra>',
            },
          ]}
          layout={{
            yaxis: { title: { text: 'Daily Revenue (Rs.)' } },
            xaxis: { title: { text: 'Order Date' } },
          }}
        />

        <PlotlyChart
          title="3. Quarterly Revenue Comparison"
          subtitle="Quarter-over-quarter sales performance"
          exportFilename="time_quarterly_comparison"
          data={[
            {
              type: 'bar',
              x: byQuarter.map((q) => q.key),
              y: byQuarter.map((q) => q.revenue),
              marker: { color: ['#0EA5E9', '#2563EB', '#16A34A', '#EAB308'] },
              text: byQuarter.map((q) => `${q.revenueSharePct}%`),
              textposition: 'outside',
              hovertemplate: '<b>%{x}</b><br>Revenue: Rs. %{y:,.2f}<extra></extra>',
            },
          ]}
          layout={{
            yaxis: { title: { text: 'Revenue (Rs.)' } },
          }}
        />

        <PlotlyChart
          title="4. Yearly Revenue Comparison"
          subtitle={
            byYear.length > 1
              ? 'Year-over-year revenue total'
              : 'Single-year dataset (2025) — yearly total baseline'
          }
          exportFilename="time_yearly_comparison"
          data={[
            {
              type: 'bar',
              x: byYear.map((y) => y.key),
              y: byYear.map((y) => y.revenue),
              marker: { color: '#2563EB' },
              width: byYear.length === 1 ? [0.4] : undefined,
              text: byYear.map((y) => formatINR(y.revenue, 0)),
              textposition: 'outside',
              hovertemplate: '<b>Year %{x}</b><br>Revenue: Rs. %{y:,.2f}<extra></extra>',
            },
          ]}
          layout={{
            yaxis: { title: { text: 'Revenue (Rs.)' } },
          }}
        />

        <PlotlyChart
          title="5. Monthly Order Count & Units Sold"
          subtitle="Order frequency vs. total units shipped each month"
          exportFilename="time_monthly_orders_units"
          data={[
            {
              type: 'bar',
              name: 'Orders',
              x: byMonth.map((m) => m.label),
              y: byMonth.map((m) => m.orders),
              marker: { color: '#0EA5E9' },
            },
            {
              type: 'bar',
              name: 'Units Sold',
              x: byMonth.map((m) => m.label),
              y: byMonth.map((m) => m.units),
              marker: { color: '#EAB308' },
            },
          ]}
          layout={{
            barmode: 'group',
            yaxis: { title: { text: 'Count' } },
            legend: { orientation: 'h', y: 1.12 },
          }}
        />

        <PlotlyChart
          title="6. Month-over-Month Sales Growth (%)"
          subtitle="Green bars show monthly expansion; red bars show contraction"
          exportFilename="time_mom_growth"
          data={[
            {
              type: 'bar',
              x: byMonth.slice(1).map((m) => m.label),
              y: byMonth.slice(1).map((m) => m.momGrowthPct ?? 0),
              marker: {
                color: byMonth
                  .slice(1)
                  .map((m) => ((m.momGrowthPct ?? 0) >= 0 ? '#16A34A' : '#EF4444')),
              },
              text: byMonth
                .slice(1)
                .map((m) =>
                  m.momGrowthPct !== null
                    ? `${m.momGrowthPct >= 0 ? '+' : ''}${m.momGrowthPct}%`
                    : ''
                ),
              textposition: 'outside',
              hovertemplate: '<b>%{x}</b><br>MoM Growth: %{y:.2f}%<extra></extra>',
            },
          ]}
          layout={{
            yaxis: { title: { text: 'MoM Growth (%)' }, ticksuffix: '%' },
          }}
        />
      </div>

      <section className="rounded-xl border border-blue-100 bg-white p-5 shadow-xs">
        <h3 className="text-[15px] font-semibold text-[#0F2942] mb-3">
          Monthly Revenue &amp; Growth Schedule
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-blue-100 bg-[#EFF6FF] text-xs uppercase text-[#1D4ED8]">
                <th className="py-2.5 px-3 text-left">Month</th>
                <th className="py-2.5 px-3 text-right">Orders</th>
                <th className="py-2.5 px-3 text-right">Units Sold</th>
                <th className="py-2.5 px-3 text-right">Revenue</th>
                <th className="py-2.5 px-3 text-right">AOV</th>
                <th className="py-2.5 px-3 text-right">MoM Growth</th>
                <th className="py-2.5 px-3 text-right">Share %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {byMonth.map((m) => (
                <tr key={m.key} className="hover:bg-[#F0F9FF]/70">
                  <td className="py-2 px-3 font-medium text-[#0F2942]">{m.label}</td>
                  <td className="py-2 px-3 text-right">{m.orders}</td>
                  <td className="py-2 px-3 text-right">{m.units}</td>
                  <td className="py-2 px-3 text-right font-semibold text-[#2563EB]">{formatINR(m.revenue)}</td>
                  <td className="py-2 px-3 text-right">{formatINR(m.avgOrderValue)}</td>
                  <td
                    className={`py-2 px-3 text-right font-semibold ${
                      m.momGrowthPct === null
                        ? 'text-slate-400'
                        : m.momGrowthPct >= 0
                          ? 'text-[#16A34A]'
                          : 'text-[#DC2626]'
                    }`}
                  >
                    {m.momGrowthPct === null
                      ? '—'
                      : `${m.momGrowthPct >= 0 ? '+' : ''}${m.momGrowthPct.toFixed(2)}%`}
                  </td>
                  <td className="py-2 px-3 text-right">{m.revenueSharePct.toFixed(2)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
