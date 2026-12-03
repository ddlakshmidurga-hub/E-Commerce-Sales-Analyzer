import { KpiCard } from '../KpiCard';
import { CHART_PALETTE, PlotlyChart } from '../PlotlyChart';
import { formatINR } from '../../lib/analyticsEngine';
import type { AnalyticsSummary } from '../../types/analytics';

interface RegionAnalysisViewProps {
  analytics: AnalyticsSummary;
}

export function RegionAnalysisView({ analytics }: RegionAnalysisViewProps) {
  const { byRegion, heatmap } = analytics;
  const topRegion = byRegion[0];
  const unknownRegion = byRegion.find((r) => r.key === 'Unknown');
  const secondRegion = byRegion[1];

  return (
    <div className="space-y-6" data-testid="view-regions">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          accent="blue"
          label="Top-Performing Region"
          value={topRegion ? topRegion.key : 'N/A'}
          sublabel={
            topRegion ? `${formatINR(topRegion.revenue)} (${topRegion.revenueSharePct}%)` : undefined
          }
        />
        <KpiCard
          accent="lightblue"
          label="Second-Largest Region"
          value={secondRegion ? secondRegion.key : 'N/A'}
          sublabel={
            secondRegion
              ? `${formatINR(secondRegion.revenue)} (${secondRegion.revenueSharePct}%)`
              : undefined
          }
        />
        <KpiCard
          accent="green"
          label="Territories Tracked"
          value={String(byRegion.length)}
          sublabel="Includes 'Unknown' imputed blanks"
        />
        <KpiCard
          accent="yellow"
          label="Unassigned Region Orders"
          value={unknownRegion ? String(unknownRegion.orders) : '0'}
          sublabel={unknownRegion ? formatINR(unknownRegion.revenue) : 'Rs. 0.00'}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <PlotlyChart
          title="1. Total Revenue by Region"
          subtitle="Regional net sales ranked from highest to lowest"
          exportFilename="region_total_revenue"
          data={[
            {
              type: 'bar',
              x: byRegion.map((r) => r.key),
              y: byRegion.map((r) => r.revenue),
              marker: { color: byRegion.map((_, i) => CHART_PALETTE[i % CHART_PALETTE.length]) },
              text: byRegion.map((r) => `${(r.revenue / 1000).toFixed(1)}K`),
              textposition: 'outside',
              hovertemplate: '<b>%{x}</b><br>Revenue: Rs. %{y:,.2f}<extra></extra>',
            },
          ]}
          layout={{ yaxis: { title: { text: 'Revenue (Rs.)' } } }}
        />

        <PlotlyChart
          title="2. Total Orders & Units Sold by Region"
          subtitle="Order frequency vs. unit volume across regions"
          exportFilename="region_orders_units"
          data={[
            {
              type: 'bar',
              name: 'Orders',
              x: byRegion.map((r) => r.key),
              y: byRegion.map((r) => r.orders),
              marker: { color: '#2563EB' },
            },
            {
              type: 'bar',
              name: 'Units Sold',
              x: byRegion.map((r) => r.key),
              y: byRegion.map((r) => r.units),
              marker: { color: '#16A34A' },
            },
          ]}
          layout={{
            barmode: 'group',
            yaxis: { title: { text: 'Count' } },
            legend: { orientation: 'h', y: 1.12 },
          }}
        />

        <PlotlyChart
          title="3. Regional Revenue Contribution"
          subtitle="Share of total business revenue per region"
          exportFilename="region_contribution_donut"
          data={[
            {
              type: 'pie',
              hole: 0.52,
              labels: byRegion.map((r) => r.key),
              values: byRegion.map((r) => r.revenue),
              marker: { colors: CHART_PALETTE, line: { color: '#FFFFFF', width: 2 } },
              textinfo: 'label+percent',
              hovertemplate: '<b>%{label}</b><br>Revenue: Rs. %{value:,.2f} (%{percent})<extra></extra>',
            },
          ]}
          layout={{ margin: { t: 24, r: 20, b: 24, l: 20 } }}
        />

        <PlotlyChart
          title="4. Category × Region Revenue Heatmap"
          subtitle="Cross-dimensional revenue intensity across categories and territories"
          exportFilename="region_category_heatmap"
          data={[
            {
              type: 'heatmap',
              x: heatmap.regions,
              y: heatmap.categories,
              z: heatmap.z,
              colorscale: 'YlGnBu',
              hovertemplate:
                '<b>%{y} — %{x}</b><br>Revenue: Rs. %{z:,.2f}<extra></extra>',
            },
          ]}
          layout={{
            margin: { t: 20, r: 24, b: 48, l: 150 },
          }}
        />
      </div>

      <section className="rounded-xl border border-blue-100 bg-white p-5 shadow-xs">
        <h3 className="text-[15px] font-semibold text-[#0F2942] mb-3">
          Regional Performance Summary
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-blue-200 bg-[#EFF6FF] text-xs uppercase text-[#1E3A8A]">
                <th className="py-2.5 px-3 text-left">Region</th>
                <th className="py-2.5 px-3 text-right">Orders</th>
                <th className="py-2.5 px-3 text-right">Units Sold</th>
                <th className="py-2.5 px-3 text-right">Revenue</th>
                <th className="py-2.5 px-3 text-right">Avg Order Value</th>
                <th className="py-2.5 px-3 text-right">Share %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-50 tabular-nums">
              {byRegion.map((r) => (
                <tr key={r.key} className="hover:bg-[#F0F7FF]/70">
                  <td className="py-2.5 px-3 font-medium text-[#0F2942]">{r.key}</td>
                  <td className="py-2.5 px-3 text-right">{r.orders}</td>
                  <td className="py-2.5 px-3 text-right">{r.units}</td>
                  <td className="py-2.5 px-3 text-right font-semibold text-[#1D4ED8]">{formatINR(r.revenue)}</td>
                  <td className="py-2.5 px-3 text-right">{formatINR(r.avgOrderValue)}</td>
                  <td className="py-2.5 px-3 text-right font-medium text-[#15803D]">{r.revenueSharePct.toFixed(2)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
