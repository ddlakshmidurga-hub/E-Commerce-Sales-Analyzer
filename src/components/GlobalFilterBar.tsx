import { RotateCcw, Check, X } from 'lucide-react';
import type { FilterState } from '../types/analytics';

interface GlobalFilterBarProps {
  draft: FilterState;
  defaults: FilterState;
  availableCategories: string[];
  availableRegions: string[];
  availablePayments: string[];
  availableProducts: string[];
  onChangeDraft: (next: FilterState) => void;
  onApply: () => void;
  onReset: () => void;
  onClearAll: () => void;
}

export function GlobalFilterBar({
  draft,
  defaults,
  availableCategories,
  availableRegions,
  availablePayments,
  availableProducts,
  onChangeDraft,
  onApply,
  onReset,
  onClearAll,
}: GlobalFilterBarProps) {
  const toggleMulti = (
    key: 'categories' | 'regions' | 'paymentMethods' | 'products',
    val: string
  ) => {
    const current = draft[key];
    const next = current.includes(val) ? current.filter((x) => x !== val) : [...current, val];
    onChangeDraft({ ...draft, [key]: next });
  };

  return (
    <section
      data-testid="global-filter-panel"
      className="rounded-xl border border-blue-100 border-t-[3px] border-t-[#0EA5E9] bg-white p-5 shadow-xs mb-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-50 pb-3">
        <div>
          <h2 className="text-sm font-semibold text-[#0F2942]">Interactive Global Slicers</h2>
          <p className="text-xs text-slate-500">
            Filter all KPIs, charts, product tables, and exports simultaneously across any dimension.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            data-testid="apply-filters-btn"
            onClick={onApply}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-3.5 py-1.5 text-xs font-semibold cursor-pointer shadow-xs transition-colors"
          >
            <Check className="w-3.5 h-3.5" />
            Apply Filters
          </button>
          <button
            type="button"
            data-testid="reset-filters-btn"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-[#F0F9FF] hover:bg-[#E0F2FE] text-[#0369A1] px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Filters
          </button>
          <button
            type="button"
            data-testid="clear-filters-btn"
            onClick={onClearAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#DC2626] px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors"
          >
            <X className="w-3.5 h-3.5" />
            Clear All Filters
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="space-y-1.5">
          <span className="block text-xs font-semibold text-[#1E3A8A]">Order Date Range</span>
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-[11px] text-slate-500">
              From
              <input
                type="date"
                data-testid="filter-date-start"
                value={draft.dateStart}
                min={defaults.dateStart}
                max={defaults.dateEnd}
                onChange={(e) => onChangeDraft({ ...draft, dateStart: e.target.value })}
                className="mt-1 w-full rounded-md border border-blue-200 bg-[#F8FAFC] px-2 py-1.5 text-xs text-slate-800 focus:border-[#2563EB]"
              />
            </label>
            <label className="block text-[11px] text-slate-500">
              To
              <input
                type="date"
                data-testid="filter-date-end"
                value={draft.dateEnd}
                min={defaults.dateStart}
                max={defaults.dateEnd}
                onChange={(e) => onChangeDraft({ ...draft, dateEnd: e.target.value })}
                className="mt-1 w-full rounded-md border border-blue-200 bg-[#F8FAFC] px-2 py-1.5 text-xs text-slate-800 focus:border-[#2563EB]"
              />
            </label>
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-semibold text-[#0369A1]">Unit Price Range (Rs.)</span>
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-[11px] text-slate-500">
              Min Price
              <input
                type="number"
                data-testid="filter-price-min"
                value={draft.priceMin}
                min={0}
                onChange={(e) => onChangeDraft({ ...draft, priceMin: Number(e.target.value) || 0 })}
                className="mt-1 w-full rounded-md border border-sky-200 bg-[#F8FAFC] px-2 py-1.5 text-xs text-slate-800 tabular-nums focus:border-[#0EA5E9]"
              />
            </label>
            <label className="block text-[11px] text-slate-500">
              Max Price
              <input
                type="number"
                data-testid="filter-price-max"
                value={draft.priceMax}
                min={0}
                onChange={(e) => onChangeDraft({ ...draft, priceMax: Number(e.target.value) || 0 })}
                className="mt-1 w-full rounded-md border border-sky-200 bg-[#F8FAFC] px-2 py-1.5 text-xs text-slate-800 tabular-nums focus:border-[#0EA5E9]"
              />
            </label>
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-semibold text-[#A16207]">Discount Range (%)</span>
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-[11px] text-slate-500">
              Min %
              <input
                type="number"
                data-testid="filter-disc-min"
                value={draft.discountMin}
                min={0}
                max={100}
                onChange={(e) => onChangeDraft({ ...draft, discountMin: Number(e.target.value) || 0 })}
                className="mt-1 w-full rounded-md border border-amber-200 bg-[#FEFCE8]/40 px-2 py-1.5 text-xs text-slate-800 tabular-nums focus:border-[#EAB308]"
              />
            </label>
            <label className="block text-[11px] text-slate-500">
              Max %
              <input
                type="number"
                data-testid="filter-disc-max"
                value={draft.discountMax}
                min={0}
                max={100}
                onChange={(e) => onChangeDraft({ ...draft, discountMax: Number(e.target.value) || 0 })}
                className="mt-1 w-full rounded-md border border-amber-200 bg-[#FEFCE8]/40 px-2 py-1.5 text-xs text-slate-800 tabular-nums focus:border-[#EAB308]"
              />
            </label>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-[#15803D]">
            Product Filter ({draft.products.length === 0 ? 'All Products' : `${draft.products.length} selected`})
            <select
              multiple
              data-testid="filter-products-select"
              value={draft.products}
              onChange={(e) => {
                const selected = Array.from(e.target.selectedOptions).map((o) => o.value);
                onChangeDraft({ ...draft, products: selected });
              }}
              className="mt-1 w-full h-[64px] rounded-md border border-emerald-200 px-2 py-1 text-xs text-slate-800 bg-white focus:border-[#16A34A]"
            >
              {availableProducts.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-2 border-t border-blue-50">
        <div>
          <span className="block text-xs font-semibold text-[#1E3A8A] mb-1.5">
            Categories ({draft.categories.length === 0 ? 'All' : draft.categories.length})
          </span>
          <div className="flex flex-wrap gap-2">
            {availableCategories.map((cat) => {
              const checked = draft.categories.includes(cat);
              return (
                <label
                  key={cat}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs cursor-pointer transition-colors ${
                    checked
                      ? 'border-[#2563EB] bg-[#EFF6FF] text-[#1E40AF] font-semibold'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-[#F0F9FF] hover:border-sky-200'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleMulti('categories', cat)}
                    className="accent-[#2563EB]"
                  />
                  {cat}
                </label>
              );
            })}
          </div>
        </div>

        <div>
          <span className="block text-xs font-semibold text-[#15803D] mb-1.5">
            Regions ({draft.regions.length === 0 ? 'All' : draft.regions.length})
          </span>
          <div className="flex flex-wrap gap-2">
            {availableRegions.map((reg) => {
              const checked = draft.regions.includes(reg);
              return (
                <label
                  key={reg}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs cursor-pointer transition-colors ${
                    checked
                      ? 'border-[#16A34A] bg-[#DCFCE7] text-[#14532D] font-semibold'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-[#F0FDF4] hover:border-emerald-200'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleMulti('regions', reg)}
                    className="accent-[#16A34A]"
                  />
                  {reg}
                </label>
              );
            })}
          </div>
        </div>

        <div>
          <span className="block text-xs font-semibold text-[#A16207] mb-1.5">
            Payment Methods ({draft.paymentMethods.length === 0 ? 'All' : draft.paymentMethods.length})
          </span>
          <div className="flex flex-wrap gap-2">
            {availablePayments.map((pay) => {
              const checked = draft.paymentMethods.includes(pay);
              return (
                <label
                  key={pay}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs cursor-pointer transition-colors ${
                    checked
                      ? 'border-[#CA8A04] bg-[#FEF9C3] text-[#713F12] font-semibold'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-[#FEFCE8] hover:border-amber-200'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleMulti('paymentMethods', pay)}
                    className="accent-[#CA8A04]"
                  />
                  {pay}
                </label>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
