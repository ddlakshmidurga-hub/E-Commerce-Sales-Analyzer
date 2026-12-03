import { KpiCard } from '../KpiCard';
import { CHART_PALETTE, PlotlyChart } from '../PlotlyChart';
import { formatINR } from '../../lib/analyticsEngine';
import type { AnalyticsSummary } from '../../types/analytics';

interface PaymentAnalysisViewProps {
  analytics: AnalyticsSummary;
}

export function PaymentAnalysisView({ analytics }: PaymentAnalysisViewProps) {
  const { byPayment } = analytics;
  const topOrderPay = byPayment[0];
  const byRevSorted = [...byPayment].sort((a, b) => b.revenue - a.revenue);
  const topRevPay = byRevSorted[0];
  const topAovPay = [...byPayment].sort((a, b) => b.avgOrderValue - a.avgOrderValue)[0];

  return (
    <div className="space-y-6" data-testid="view-payments">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          accent="purple"
          label="Most Frequent Payment Method"
          value={topOrderPay ? topOrderPay.key : 'N/A'}
          sublabel={
            topOrderPay ? `${topOrderPay.orders} orders (${topOrderPay.orderSharePct}%)` : undefined
          }
        />
        <KpiCard
          accent="blue"
          label="Highest Revenue Method"
          value={topRevPay ? topRevPay.key : 'N/A'}
          sublabel={
            topRevPay ? `${formatINR(topRevPay.revenue)} (${topRevPay.revenueSharePct}%)` : undefined
          }
        />
        <KpiCard
          accent="yellow"
          label="Highest AOV Payment Method"
          value={topAovPay ? topAovPay.key : 'N/A'}
          sublabel={topAovPay ? `${formatINR(topAovPay.avgOrderValue)} per order` : undefined}
        />
        <KpiCard
          accent="green"
          label="Payment Channels"
          value={String(byPayment.length)}
          sublabel="Standardised after COD cleanup"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <PlotlyChart
          title="1. Orders by Payment Method"
          subtitle="Checkout frequency across payment channels"
          exportFilename="payment_orders_bar"
          data={[
            {
              type: 'bar',
              orientation: 'h',
              y: [...byPayment].reverse().map((p) => p.key),
              x: [...byPayment].reverse().map((p) => p.orders),
              marker: {
                color: [...byPayment]
                  .reverse()
                  .map((_, i) => CHART_PALETTE[i % CHART_PALETTE.length]),
              },
              text: [...byPayment].reverse().map((p) => String(p.orders)),
              textposition: 'outside',
              hovertemplate: '<b>%{y}</b><br>Orders: %{x}<extra></extra>',
            },
          ]}
          layout={{
            margin: { t: 20, r: 40, b: 44, l: 135 },
            xaxis: { title: { text: 'Number of Orders' } },
          }}
        />

        <PlotlyChart
          title="2. Revenue by Payment Method"
          subtitle="Total net revenue settled through each payment channel"
          exportFilename="payment_revenue_bar"
          data={[
            {
              type: 'bar',
              x: byRevSorted.map((p) => p.key),
              y: byRevSorted.map((p) => p.revenue),
              marker: { color: '#0EA5E9' },
              text: byRevSorted.map((p) => `${p.revenueSharePct}%`),
              textposition: 'outside',
              hovertemplate: '<b>%{x}</b><br>Revenue: Rs. %{y:,.2f}<extra></extra>',
            },
          ]}
          layout={{
            yaxis: { title: { text: 'Revenue (Rs.)' } },
            margin: { t: 28, r: 20, b: 68, l: 68 },
          }}
        />

        <PlotlyChart
          title="3. Payment Method Distribution (Orders)"
          subtitle="Proportion of transactions across checkout options"
          exportFilename="payment_distribution_donut"
          data={[
            {
              type: 'pie',
              hole: 0.52,
              labels: byPayment.map((p) => p.key),
              values: byPayment.map((p) => p.orders),
              marker: { colors: CHART_PALETTE, line: { color: '#FFFFFF', width: 2 } },
              textinfo: 'label+percent',
              hovertemplate: '<b>%{label}</b><br>Orders: %{value} (%{percent})<extra></extra>',
            },
          ]}
          layout={{ margin: { t: 24, r: 20, b: 24, l: 20 } }}
        />

        <PlotlyChart
          title="4. Average Order Value by Payment Method"
          subtitle="Basket value differences across payment preferences"
          exportFilename="payment_aov_bar"
          data={[
            {
              type: 'bar',
              x: byPayment.map((p) => p.key),
              y: byPayment.map((p) => p.avgOrderValue),
              marker: { color: '#EAB308' },
              text: byPayment.map((p) => p.avgOrderValue.toFixed(0)),
              textposition: 'outside',
              hovertemplate: '<b>%{x}</b><br>AOV: Rs. %{y:,.2f}<extra></extra>',
            },
          ]}
          layout={{
            yaxis: { title: { text: 'Average Order Value (Rs.)' } },
            margin: { t: 28, r: 20, b: 68, l: 68 },
          }}
        />
      </div>

      <section className="rounded-xl border border-blue-100 bg-white p-5 shadow-xs">
        <h3 className="text-[15px] font-semibold text-[#0F2942] mb-3">
          Payment Channel Performance Summary
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-blue-200 bg-[#EFF6FF] text-xs uppercase text-[#1E3A8A]">
                <th className="py-2.5 px-3 text-left">Payment Method</th>
                <th className="py-2.5 px-3 text-right">Orders</th>
                <th className="py-2.5 px-3 text-right">Order Share %</th>
                <th className="py-2.5 px-3 text-right">Units Sold</th>
                <th className="py-2.5 px-3 text-right">Revenue</th>
                <th className="py-2.5 px-3 text-right">Revenue Share %</th>
                <th className="py-2.5 px-3 text-right">Avg Order Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-50 tabular-nums">
              {byPayment.map((p) => (
                <tr key={p.key} className="hover:bg-[#F0F7FF]/70">
                  <td className="py-2.5 px-3 font-medium text-[#0F2942]">{p.key}</td>
                  <td className="py-2.5 px-3 text-right">{p.orders}</td>
                  <td className="py-2.5 px-3 text-right">{p.orderSharePct.toFixed(2)}%</td>
                  <td className="py-2.5 px-3 text-right">{p.units}</td>
                  <td className="py-2.5 px-3 text-right font-semibold text-[#1D4ED8]">{formatINR(p.revenue)}</td>
                  <td className="py-2.5 px-3 text-right font-medium text-[#15803D]">{p.revenueSharePct.toFixed(2)}%</td>
                  <td className="py-2.5 px-3 text-right">{formatINR(p.avgOrderValue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
