import { useMemo, useState } from 'react';
import { Search, ArrowUpDown } from 'lucide-react';
import { KpiCard } from '../KpiCard';
import { CHART_PALETTE, PlotlyChart } from '../PlotlyChart';
import { formatINR, round2 } from '../../lib/analyticsEngine';
import type { AnalyticsSummary, ProductSummary } from '../../types/analytics';

interface ProductAnalysisViewProps {
  analytics: AnalyticsSummary;
}

type SortKey = 'key' | 'category' | 'units' | 'revenue' | 'avgSellingPrice' | 'orders' | 'revenueSharePct';

export function ProductAnalysisView({ analytics }: ProductAnalysisViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [sortKey, setSortKey] = useState<SortKey>('revenue');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const { byProduct, top10Products, bottom10Products } = analytics;
  const topProd = byProduct[0];
  const bottomProd = byProduct[byProduct.length - 1];

  const categories = useMemo(
    () => ['ALL', ...Array.from(new Set(byProduct.map((p) => p.category))).sort()],
    [byProduct]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return byProduct
      .filter((p) => {
        if (categoryFilter !== 'ALL' && p.category !== categoryFilter) return false;
        if (q && !p.key.toLowerCase().includes(q) && !p.category.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        const av = a[sortKey];
        const bv = b[sortKey];
        if (typeof av === 'number' && typeof bv === 'number') {
          return sortDir === 'asc' ? av - bv : bv - av;
        }
        return sortDir === 'asc'
          ? String(av).localeCompare(String(bv))
          : String(bv).localeCompare(String(av));
      });
  }, [byProduct, search, categoryFilter, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filteredProducts.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'key' || key === 'category' ? 'asc' : 'desc');
    }
    setPage(1);
  };

  const donutSlices = useMemo(() => {
    const top8 = byProduct.slice(0, 8);
    const rest = byProduct.slice(8);
    const restRev = round2(rest.reduce((s, p) => s + p.revenue, 0));
    const labels = top8.map((p) => p.key);
    const values = top8.map((p) => p.revenue);
    if (restRev > 0) {
      labels.push(`Other (${rest.length} products)`);
      values.push(restRev);
    }
    return { labels, values };
  }, [byProduct]);

  const sortedByUnits = useMemo(() => [...byProduct].sort((a, b) => b.units - a.units), [byProduct]);
  const sortedByAsp = useMemo(
    () => [...byProduct].sort((a, b) => b.avgSellingPrice - a.avgSellingPrice),
    [byProduct]
  );
  const sortedByOrders = useMemo(() => [...byProduct].sort((a, b) => b.orders - a.orders), [byProduct]);

  return (
    <div className="space-y-6" data-testid="view-products">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Active Products"
          value={String(byProduct.length)}
          sublabel={`Across ${analytics.kpis.totalCategories} categories`}
          accent="blue"
        />
        <KpiCard
          label="Top Revenue Product"
          value={topProd ? topProd.key : 'N/A'}
          sublabel={topProd ? `${formatINR(topProd.revenue)} (${topProd.revenueSharePct}%)` : undefined}
          accent="green"
        />
        <KpiCard
          label="Lowest Revenue Product"
          value={bottomProd ? bottomProd.key : 'N/A'}
          sublabel={bottomProd ? `${formatINR(bottomProd.revenue)} (${bottomProd.revenueSharePct}%)` : undefined}
          accent="red"
        />
        <KpiCard
          label="Overall Avg Selling Price"
          value={formatINR(analytics.kpis.avgSellingPrice)}
          sublabel="Net revenue / total units sold"
          accent="yellow"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <PlotlyChart
          title="1. Total Revenue by Product"
          subtitle={`All ${byProduct.length} products ranked by net revenue`}
          height={Math.max(420, byProduct.length * 18)}
          exportFilename="product_total_revenue"
          data={[
            {
              type: 'bar',
              orientation: 'h',
              y: [...byProduct].reverse().map((p) => p.key),
              x: [...byProduct].reverse().map((p) => p.revenue),
              marker: { color: '#2563EB' },
              hovertemplate: '<b>%{y}</b><br>Revenue: Rs. %{x:,.2f}<extra></extra>',
            },
          ]}
          layout={{
            margin: { t: 20, r: 24, b: 44, l: 145 },
            xaxis: { title: { text: 'Revenue (Rs.)' } },
          }}
        />

        <PlotlyChart
          title="2. Total Quantity Sold by Product"
          subtitle="Units sold across products (sorted high to low)"
          height={Math.max(420, byProduct.length * 18)}
          exportFilename="product_quantity_sold"
          data={[
            {
              type: 'bar',
              x: sortedByUnits.map((p) => p.key),
              y: sortedByUnits.map((p) => p.units),
              marker: { color: '#EAB308' },
              hovertemplate: '<b>%{x}</b><br>Units Sold: %{y}<extra></extra>',
            },
          ]}
          layout={{
            margin: { t: 20, r: 20, b: 110, l: 58 },
            xaxis: { tickangle: -40 },
            yaxis: { title: { text: 'Units Sold' } },
          }}
        />

        <PlotlyChart
          title="3. Average Selling Price by Product"
          subtitle="Effective post-discount price per unit (Revenue / Units)"
          height={Math.max(420, byProduct.length * 18)}
          exportFilename="product_avg_selling_price"
          data={[
            {
              type: 'bar',
              orientation: 'h',
              y: [...sortedByAsp].reverse().map((p) => p.key),
              x: [...sortedByAsp].reverse().map((p) => p.avgSellingPrice),
              marker: { color: '#0EA5E9' },
              hovertemplate: '<b>%{y}</b><br>Avg Selling Price: Rs. %{x:,.2f}<extra></extra>',
            },
          ]}
          layout={{
            margin: { t: 20, r: 24, b: 44, l: 145 },
            xaxis: { title: { text: 'Avg Selling Price (Rs.)' } },
          }}
        />

        <PlotlyChart
          title="4. Product-Wise Order Distribution"
          subtitle="Number of validated orders containing each SKU"
          height={Math.max(420, byProduct.length * 18)}
          exportFilename="product_order_distribution"
          data={[
            {
              type: 'bar',
              x: sortedByOrders.map((p) => p.key),
              y: sortedByOrders.map((p) => p.orders),
              marker: { color: '#16A34A' },
              hovertemplate: '<b>%{x}</b><br>Orders: %{y}<extra></extra>',
            },
          ]}
          layout={{
            margin: { t: 20, r: 20, b: 110, l: 58 },
            xaxis: { tickangle: -40 },
            yaxis: { title: { text: 'Order Count' } },
          }}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <PlotlyChart
          title="5. Top 10 Revenue-Generating Products"
          subtitle="Leading 10 SKUs driving maximum sales value"
          exportFilename="product_top10_revenue"
          data={[
            {
              type: 'bar',
              orientation: 'h',
              y: [...top10Products].reverse().map((p) => p.key),
              x: [...top10Products].reverse().map((p) => p.revenue),
              marker: {
                color: [...top10Products]
                  .reverse()
                  .map((_, i) => CHART_PALETTE[i % CHART_PALETTE.length]),
              },
              text: [...top10Products].reverse().map((p) => `${p.revenueSharePct}%`),
              textposition: 'outside',
              hovertemplate: '<b>%{y}</b><br>Revenue: Rs. %{x:,.2f}<extra></extra>',
            },
          ]}
          layout={{
            margin: { t: 20, r: 44, b: 44, l: 140 },
            xaxis: { title: { text: 'Revenue (Rs.)' } },
          }}
        />

        <PlotlyChart
          title="6. Bottom 10 Revenue-Generating Products"
          subtitle="Lowest-earning SKUs — candidates for bundling or pricing review"
          exportFilename="product_bottom10_revenue"
          data={[
            {
              type: 'bar',
              orientation: 'h',
              y: bottom10Products.map((p) => p.key),
              x: bottom10Products.map((p) => p.revenue),
              marker: { color: '#EF4444' },
              text: bottom10Products.map((p) => `${p.revenueSharePct}%`),
              textposition: 'outside',
              hovertemplate: '<b>%{y}</b><br>Revenue: Rs. %{x:,.2f}<extra></extra>',
            },
          ]}
          layout={{
            margin: { t: 20, r: 44, b: 44, l: 140 },
            xaxis: { title: { text: 'Revenue (Rs.)' } },
          }}
        />

        <PlotlyChart
          title="7. Product Revenue Contribution"
          subtitle="Share of total revenue across top 8 SKUs vs. remaining catalogue"
          exportFilename="product_revenue_contribution"
          data={[
            {
              type: 'pie',
              hole: 0.5,
              labels: donutSlices.labels,
              values: donutSlices.values,
              marker: { colors: [...CHART_PALETTE, '#94A3B8'] },
              textinfo: 'label+percent',
              hovertemplate: '<b>%{label}</b><br>Revenue: Rs. %{value:,.2f} (%{percent})<extra></extra>',
            },
          ]}
          layout={{
            showlegend: false,
            margin: { t: 24, r: 24, b: 24, l: 24 },
          }}
        />

        <PlotlyChart
          title="8. Product-Wise Performance Comparison"
          subtitle="Quantity Sold vs. Revenue (bubble size = order count, color = Avg Selling Price)"
          exportFilename="product_performance_comparison"
          data={[
            {
              type: 'scatter',
              mode: 'markers',
              x: byProduct.map((p) => p.units),
              y: byProduct.map((p) => p.revenue),
              text: byProduct.map((p) => `${p.key} (${p.category})`),
              marker: {
                size: byProduct.map((p) => Math.max(10, Math.min(34, p.orders * 0.65))),
                color: byProduct.map((p) => p.avgSellingPrice),
                colorscale: 'Portland',
                showscale: true,
                colorbar: { title: { text: 'ASP (Rs.)' } },
                line: { color: '#0F2942', width: 1 },
              },
              hovertemplate:
                '<b>%{text}</b><br>Units Sold: %{x}<br>Revenue: Rs. %{y:,.2f}<extra></extra>',
            },
          ]}
          layout={{
            xaxis: { title: { text: 'Total Units Sold' } },
            yaxis: { title: { text: 'Total Revenue (Rs.)' } },
            margin: { t: 20, r: 20, b: 50, l: 68 },
          }}
        />
      </div>

      <section
        data-testid="product-table-section"
        className="rounded-xl border border-blue-100 bg-white p-5 shadow-xs space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-[15px] font-semibold text-[#0F2942]">
              Product Performance Ledger
            </h3>
            <p className="text-xs text-slate-500">
              Showing {filteredProducts.length} products — sort any column or filter by name/category.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
              <input
                type="text"
                data-testid="product-search-input"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search product or category..."
                className="pl-8 pr-3 py-1.5 rounded-lg border border-blue-200 text-xs text-slate-800 w-56"
              />
            </label>
            <select
              data-testid="product-category-filter"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-blue-200 px-2.5 py-1.5 text-xs text-slate-800 bg-white"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'ALL' ? 'All Categories' : cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-blue-100 bg-[#EFF6FF] text-xs uppercase text-[#1D4ED8]">
                {(
                  [
                    ['key', 'Product Name', 'left'],
                    ['category', 'Category', 'left'],
                    ['units', 'Quantity Sold', 'right'],
                    ['revenue', 'Total Revenue', 'right'],
                    ['avgSellingPrice', 'Avg Selling Price', 'right'],
                    ['orders', 'Orders', 'right'],
                    ['revenueSharePct', 'Revenue Share %', 'right'],
                  ] as Array<[SortKey, string, 'left' | 'right']>
                ).map(([colKey, label, align]) => (
                  <th key={colKey} className={`py-2.5 px-3 text-${align}`}>
                    <button
                      type="button"
                      onClick={() => handleSort(colKey)}
                      className={`inline-flex items-center gap-1 font-semibold hover:text-[#0F2942] cursor-pointer ${
                        align === 'right' ? 'flex-row-reverse' : ''
                      }`}
                    >
                      <span>{label}</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {pageRows.map((row: ProductSummary) => (
                <tr key={row.key} className="hover:bg-[#F0F9FF]/70">
                  <td className="py-2.5 px-3 font-medium text-[#0F2942]">{row.key}</td>
                  <td className="py-2.5 px-3 text-slate-600">{row.category}</td>
                  <td className="py-2.5 px-3 text-right">{row.units.toLocaleString()}</td>
                  <td className="py-2.5 px-3 text-right font-semibold text-[#2563EB]">
                    {formatINR(row.revenue)}
                  </td>
                  <td className="py-2.5 px-3 text-right">{formatINR(row.avgSellingPrice)}</td>
                  <td className="py-2.5 px-3 text-right">{row.orders}</td>
                  <td className="py-2.5 px-3 text-right">{row.revenueSharePct.toFixed(2)}%</td>
                </tr>
              ))}
              {pageRows.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-xs text-slate-500">
                    No matching products found for "{search}".
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-600 pt-2 border-t border-slate-100">
          <span className="tabular-nums">
            Page {safePage} of {totalPages} ({filteredProducts.length} products)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-md border border-blue-200 px-2.5 py-1 disabled:opacity-40 hover:bg-[#EFF6FF] cursor-pointer"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-md border border-blue-200 px-2.5 py-1 disabled:opacity-40 hover:bg-[#EFF6FF] cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
