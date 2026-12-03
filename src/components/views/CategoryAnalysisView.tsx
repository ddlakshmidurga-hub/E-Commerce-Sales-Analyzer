import { KpiCard } from '../KpiCard';
import { CHART_PALETTE, PlotlyChart } from '../PlotlyChart';
import { formatINR } from '../../lib/analyticsEngine';
import type { AnalyticsSummary } from '../../types/analytics';

interface CategoryAnalysisViewProps {
  analytics: AnalyticsSummary;
}

export function CategoryAnalysisView({ analytics }: CategoryAnalysisViewProps) {
  const { byCategory, revenueStats } = analytics;
  const topRevenueCat = byCategory[0];
  const topOrdersCat = [...byCategory].sort((a, b) => b.orders - a.orders)[0];
  const topAovCat = [...byCategory].sort((a, b) => b.avgOrderValue - a.avgOrderValue)[0];
  const bottomCat = byCategory[byCategory.length - 1];

  const byOrdersSorted = [...byCategory].sort((a, b) => b.orders - a.orders);
  const byAovSorted = [...byCategory].sort((a, b) => b.avgOrderValue - a.avgOrderValue);
  const byUnitsSorted = [...byCategory].sort((a, b) => b.units - a.units);

  return (
    <div className="space-y-6" data-testid="view-categories">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Top-Performing Category"
          value={topRevenueCat ? topRevenueCat.key : 'N/A'}
          sublabel={
            topRevenueCat
              ? `${formatINR(topRevenueCat.revenue)} (${topRevenueCat.revenueSharePct}% share)`
              : undefined
          }
          accent="blue"
        />
        <KpiCard
          label="Highest Order Volume"
          value={topOrdersCat ? topOrdersCat.key : 'N/A'}
          sublabel={
            topOrdersCat
              ? `${topOrdersCat.orders} orders · ${topOrdersCat.units} units`
              : undefined
          }
          accent="green"
        />
        <KpiCard
          label="Highest Average Order Value"
          value={topAovCat ? `${topAovCat.key}` : 'N/A'}
          sublabel={topAovCat ? `${formatINR(topAovCat.avgOrderValue)} per order` : undefined}
          accent="yellow"
        />
        <KpiCard
          label="Lowest Revenue Category"
          value={bottomCat ? bottomCat.key : 'N/A'}
          sublabel={
            bottomCat ? `${formatINR(bottomCat.revenue)} (${bottomCat.revenueSharePct}%)` : undefined
          }
          accent="red"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <PlotlyChart
          title="1. Total Revenue by Product Category"
          subtitle="Category revenue ranking"
          exportFilename="category_revenue"
          data={[
            {
              type: 'bar',
              x: byCategory.map((c) => c.key),
              y: byCategory.map((c) => c.revenue),
              marker: { color: byCategory.map((_, i) => CHART_PALETTE[i % CHART_PALETTE.length]) },
              text: byCategory.map((c) => `${(c.revenue / 1000).toFixed(1)}K`),
              textposition: 'outside',
              hovertemplate: '<b>%{x}</b><br>Revenue: Rs. %{y:,.2f}<extra></extra>',
            },
          ]}
          layout={{
            yaxis: { title: { text: 'Revenue (Rs.)' } },
            margin: { t: 28, r: 20, b: 70, l: 68 },
          }}
        />

        <PlotlyChart
          title="2. Total Quantity Sold by Category"
          subtitle="Total unit volume moved across categories"
          exportFilename="category_quantity_sold"
          data={[
            {
              type: 'bar',
              x: byUnitsSorted.map((c) => c.key),
              y: byUnitsSorted.map((c) => c.units),
              marker: { color: '#0EA5E9' },
              text: byUnitsSorted.map((c) => String(c.units)),
              textposition: 'outside',
              hovertemplate: '<b>%{x}</b><br>Units Sold: %{y}<extra></extra>',
            },
          ]}
          layout={{
            yaxis: { title: { text: 'Units Sold' } },
            margin: { t: 28, r: 20, b: 70, l: 58 },
          }}
        />

        <PlotlyChart
          title="3. Average Revenue (AOV) by Category vs. Overall Mean"
          subtitle={`Red dashed reference line shows overall mean (${formatINR(revenueStats.mean)})`}
          exportFilename="category_average_order_value"
          data={[
            {
              type: 'bar',
              x: byAovSorted.map((c) => c.key),
              y: byAovSorted.map((c) => c.avgOrderValue),
              marker: { color: '#2563EB' },
              text: byAovSorted.map((c) => c.avgOrderValue.toFixed(0)),
              textposition: 'outside',
              hovertemplate: '<b>%{x}</b><br>AOV: Rs. %{y:,.2f}<extra></extra>',
            },
          ]}
          layout={{
            yaxis: { title: { text: 'Average Revenue per Order (Rs.)' } },
            margin: { t: 28, r: 20, b: 70, l: 68 },
            shapes: [
              {
                type: 'line',
                xref: 'paper',
                x0: 0,
                x1: 1,
                y0: revenueStats.mean,
                y1: revenueStats.mean,
                line: { color: '#DC2626', width: 2.5, dash: 'dash' },
              },
            ],
            annotations: [
              {
                xref: 'paper',
                x: 0.99,
                y: revenueStats.mean,
                text: `Overall Mean: Rs. ${revenueStats.mean.toFixed(0)}`,
                showarrow: false,
                yanchor: 'bottom',
                xanchor: 'right',
                font: { color: '#DC2626', size: 11 },
              },
            ],
          }}
        />

        <PlotlyChart
          title="4. Category-Wise Sales Contribution"
          subtitle="Percentage share of total net revenue"
          exportFilename="category_sales_contribution"
          data={[
            {
              type: 'pie',
              hole: 0.52,
              labels: byCategory.map((c) => c.key),
              values: byCategory.map((c) => c.revenue),
              marker: { colors: CHART_PALETTE },
              textinfo: 'label+percent',
              hovertemplate: '<b>%{label}</b><br>Revenue: Rs. %{value:,.2f} (%{percent})<extra></extra>',
            },
          ]}
          layout={{
            margin: { t: 24, r: 20, b: 24, l: 20 },
          }}
        />

        <PlotlyChart
          title="5. Category-Wise Order Distribution"
          subtitle="Order count ranked across categories"
          exportFilename="category_order_distribution"
          data={[
            {
              type: 'bar',
              x: byOrdersSorted.map((c) => c.key),
              y: byOrdersSorted.map((c) => c.orders),
              marker: { color: '#16A34A' },
              text: byOrdersSorted.map((c) => String(c.orders)),
              textposition: 'outside',
              hovertemplate: '<b>%{x}</b><br>Orders: %{y}<extra></extra>',
            },
          ]}
          layout={{
            yaxis: { title: { text: 'Number of Orders' } },
            margin: { t: 28, r: 20, b: 70, l: 58 },
          }}
        />

        <section className="rounded-xl border border-blue-100 bg-white p-5 shadow-xs">
          <h3 className="text-[15px] font-semibold text-[#0F2942] mb-1">
            Category Performance Breakdown Table
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Complete comparison of revenue, order volume, units, and average ticket size.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-blue-100 bg-[#EFF6FF] text-xs uppercase text-[#1D4ED8]">
                  <th className="py-2.5 px-3 text-left">Category</th>
                  <th className="py-2.5 px-3 text-right">Orders</th>
                  <th className="py-2.5 px-3 text-right">Units</th>
                  <th className="py-2.5 px-3 text-right">Revenue</th>
                  <th className="py-2.5 px-3 text-right">AOV</th>
                  <th className="py-2.5 px-3 text-right">Share %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {byCategory.map((cat) => (
                  <tr key={cat.key} className="hover:bg-[#F0F9FF]/70">
                    <td className="py-2.5 px-3 font-medium text-[#0F2942]">{cat.key}</td>
                    <td className="py-2.5 px-3 text-right">{cat.orders}</td>
                    <td className="py-2.5 px-3 text-right">{cat.units}</td>
                    <td className="py-2.5 px-3 text-right font-semibold text-[#2563EB]">{formatINR(cat.revenue)}</td>
                    <td className="py-2.5 px-3 text-right">{formatINR(cat.avgOrderValue)}</td>
                    <td className="py-2.5 px-3 text-right">{cat.revenueSharePct.toFixed(2)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
