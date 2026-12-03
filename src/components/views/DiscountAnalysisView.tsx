import { KpiCard } from '../KpiCard';
import { PlotlyChart } from '../PlotlyChart';
import { formatINR } from '../../lib/analyticsEngine';
import type { AnalyticsSummary, CleanSalesRecord } from '../../types/analytics';

interface DiscountAnalysisViewProps {
  analytics: AnalyticsSummary;
  orders: CleanSalesRecord[];
}

export function DiscountAnalysisView({ analytics, orders }: DiscountAnalysisViewProps) {
  const { discountAnalysis } = analytics;

  return (
    <div className="space-y-6" data-testid="view-discounts">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          accent="lightblue"
          label="Gross Revenue (Before Discount)"
          value={formatINR(discountAnalysis.grossRevenueBeforeDiscount)}
          sublabel="Sum of Quantity × Unit_Price"
        />
        <KpiCard
          accent="green"
          label="Net Revenue (After Discount)"
          value={formatINR(discountAnalysis.netRevenueAfterDiscount)}
          sublabel={`Total markdown ${formatINR(discountAnalysis.totalDiscountAmount)}`}
        />
        <KpiCard
          accent="red"
          label="Effective Discount Rate"
          value={`${discountAnalysis.effectiveDiscountPct.toFixed(2)}%`}
          sublabel={`Order range ${discountAnalysis.minDiscountPct}% – ${discountAnalysis.maxDiscountPct}%`}
        />
        <KpiCard
          accent="yellow"
          label="Discount vs. Quantity (r)"
          value={
            discountAnalysis.corrDiscountQty !== null
              ? discountAnalysis.corrDiscountQty.toFixed(3)
              : 'N/A'
          }
          sublabel={`Qty vs. Revenue r = ${discountAnalysis.corrQtyRevenue?.toFixed(3) ?? 'N/A'}`}
        />
      </div>

      <div className="rounded-xl border border-amber-200 bg-[#FEFCE8] px-4 py-3 text-xs text-[#713F12]">
        Analytical note: Cost of Goods Sold (COGS) is not present in the dataset, so profit and margin are intentionally omitted in accordance with strict data-integrity standards.
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <PlotlyChart
          title="1. Gross Revenue Before vs. Net Revenue After Discount"
          subtitle="Category-level revenue impact of promotional markdowns"
          exportFilename="discount_gross_vs_net_category"
          data={[
            {
              type: 'bar',
              name: 'Gross (Before Discount)',
              x: discountAnalysis.byCategory.map((c) => c.category),
              y: discountAnalysis.byCategory.map((c) => c.grossRevenue),
              marker: { color: '#0EA5E9' },
            },
            {
              type: 'bar',
              name: 'Net (After Discount)',
              x: discountAnalysis.byCategory.map((c) => c.category),
              y: discountAnalysis.byCategory.map((c) => c.netRevenue),
              marker: { color: '#16A34A' },
            },
          ]}
          layout={{
            barmode: 'group',
            yaxis: { title: { text: 'Revenue (Rs.)' } },
            legend: { orientation: 'h', y: 1.12 },
            margin: { t: 28, r: 20, b: 68, l: 68 },
          }}
        />

        <PlotlyChart
          title="2. Average Discount Rate by Category (%)"
          subtitle="Mean discount percentage offered across product categories"
          exportFilename="discount_avg_by_category"
          data={[
            {
              type: 'bar',
              x: discountAnalysis.byCategory.map((c) => c.category),
              y: discountAnalysis.byCategory.map((c) => c.avgDiscountPct),
              marker: { color: '#EF4444' },
              text: discountAnalysis.byCategory.map((c) => `${c.avgDiscountPct}%`),
              textposition: 'outside',
              hovertemplate: '<b>%{x}</b><br>Avg Discount: %{y:.2f}%<extra></extra>',
            },
          ]}
          layout={{
            yaxis: { title: { text: 'Avg Discount (%)' }, ticksuffix: '%' },
            margin: { t: 28, r: 20, b: 68, l: 58 },
          }}
        />

        <PlotlyChart
          title="3. Discount Tier Performance (Revenue & Orders)"
          subtitle="Revenue generated and order counts across discrete discount tiers"
          exportFilename="discount_tier_performance"
          data={[
            {
              type: 'bar',
              name: 'Net Revenue',
              x: discountAnalysis.byTier.map((t) => t.label),
              y: discountAnalysis.byTier.map((t) => t.revenue),
              marker: { color: '#2563EB' },
              hovertemplate: '<b>%{x} Discount</b><br>Net Revenue: Rs. %{y:,.2f}<extra></extra>',
            },
          ]}
          layout={{
            yaxis: { title: { text: 'Net Revenue (Rs.)' } },
            xaxis: { title: { text: 'Discount Tier' } },
          }}
        />

        <PlotlyChart
          title="4. Discount (%) vs. Order Quantity Relationship"
          subtitle={`Average basket quantity across discount tiers (Pearson r = ${discountAnalysis.corrDiscountQty ?? 'N/A'})`}
          exportFilename="discount_vs_quantity"
          data={[
            {
              type: 'scatter',
              mode: 'lines+markers',
              x: discountAnalysis.byTier.map((t) => t.discountPct),
              y: discountAnalysis.byTier.map((t) => t.avgQuantity),
              line: { color: '#16A34A', width: 2.8 },
              marker: { color: '#EAB308', size: 11, line: { color: '#FFFFFF', width: 1.5 } },
              hovertemplate:
                '<b>%{x}% Discount</b><br>Avg Quantity: %{y:.2f} units/order<extra></extra>',
            },
          ]}
          layout={{
            xaxis: { title: { text: 'Discount (%)' }, ticksuffix: '%' },
            yaxis: { title: { text: 'Avg Quantity per Order' }, range: [0, 4] },
          }}
        />

        <PlotlyChart
          title="5. Unit Price Distribution Across Orders"
          subtitle={`Average unit list price: ${formatINR(discountAnalysis.avgUnitPrice)}`}
          exportFilename="pricing_unit_price_histogram"
          data={[
            {
              type: 'histogram',
              x: orders.map((o) => o.Unit_Price),
              nbinsx: 20,
              marker: { color: '#0EA5E9', line: { color: '#FFFFFF', width: 1 } },
              hovertemplate: 'Unit Price Rs. %{x}<br>Orders: %{y}<extra></extra>',
            },
          ]}
          layout={{
            xaxis: { title: { text: 'Unit Price (Rs.)' } },
            yaxis: { title: { text: 'Order Frequency' } },
          }}
        />

        <PlotlyChart
          title="6. Order Revenue Distribution"
          subtitle={`Mean ${formatINR(analytics.revenueStats.mean)} vs. Median ${formatINR(analytics.revenueStats.median)} (right-skewed)`}
          exportFilename="pricing_revenue_histogram"
          data={[
            {
              type: 'histogram',
              x: orders.map((o) => o.Revenue),
              nbinsx: 24,
              marker: { color: '#2563EB', line: { color: '#FFFFFF', width: 1 } },
              hovertemplate: 'Order Revenue Rs. %{x}<br>Orders: %{y}<extra></extra>',
            },
          ]}
          layout={{
            xaxis: { title: { text: 'Order Revenue (Rs.)' } },
            yaxis: { title: { text: 'Order Frequency' } },
          }}
        />
      </div>

      <section className="rounded-xl border border-blue-100 bg-white p-5 shadow-xs">
        <h3 className="text-[15px] font-semibold text-[#0F2942] mb-3">
          Discount Tier Breakdown
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-blue-200 bg-[#EFF6FF] text-xs uppercase text-[#1E3A8A]">
                <th className="py-2.5 px-3 text-left">Discount Tier</th>
                <th className="py-2.5 px-3 text-right">Orders</th>
                <th className="py-2.5 px-3 text-right">Units Sold</th>
                <th className="py-2.5 px-3 text-right">Avg Qty / Order</th>
                <th className="py-2.5 px-3 text-right">Gross Revenue</th>
                <th className="py-2.5 px-3 text-right">Net Revenue</th>
                <th className="py-2.5 px-3 text-right">Avg Order Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-50 tabular-nums">
              {discountAnalysis.byTier.map((t) => (
                <tr key={t.label} className="hover:bg-[#F0F7FF]/70">
                  <td className="py-2.5 px-3 font-medium text-[#0F2942]">{t.label}</td>
                  <td className="py-2.5 px-3 text-right">{t.orders}</td>
                  <td className="py-2.5 px-3 text-right">{t.units}</td>
                  <td className="py-2.5 px-3 text-right">{t.avgQuantity.toFixed(2)}</td>
                  <td className="py-2.5 px-3 text-right">{formatINR(t.grossRevenue)}</td>
                  <td className="py-2.5 px-3 text-right font-semibold text-[#15803D]">{formatINR(t.revenue)}</td>
                  <td className="py-2.5 px-3 text-right">{formatINR(t.avgOrderValue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
