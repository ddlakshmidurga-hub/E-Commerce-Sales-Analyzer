import { SlidersHorizontal, Download, FileDown, Menu, UploadCloud } from 'lucide-react';

interface TopBarProps {
  sectionTitle: string;
  sectionSubtitle: string;
  filteredCount: number;
  totalCount: number;
  activeFilterCount: number;
  filtersExpanded: boolean;
  onToggleFilters: () => void;
  onQuickExportPdf: () => void;
  exportingPdf: boolean;
  onQuickExportExcel: () => void;
  exportingExcel: boolean;
  onReturnToUpload: () => void;
  onOpenMobileMenu: () => void;
  datasetSourceLabel: string;
}

export function TopBar({
  sectionTitle,
  sectionSubtitle,
  filteredCount,
  totalCount,
  activeFilterCount,
  filtersExpanded,
  onToggleFilters,
  onQuickExportPdf,
  exportingPdf,
  onQuickExportExcel,
  exportingExcel,
  onReturnToUpload,
  onOpenMobileMenu,
  datasetSourceLabel,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-blue-100">
      <div className="h-1 bg-gradient-to-r from-[#2563EB] via-[#0EA5E9] via-[#16A34A] via-[#EAB308] to-[#EF4444]" />
      <div className="px-4 sm:px-6 lg:px-8 py-3.5 max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="lg:hidden p-2 rounded-lg border border-blue-200 bg-[#EFF6FF] text-[#1D4ED8] hover:bg-blue-100"
          >
            <Menu className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold text-[#0F2942] truncate">
              E-Commerce Sales Performance Analytics Dashboard
            </h1>
            <p className="text-xs text-slate-500 truncate">
              <span className="font-semibold text-[#0284C7]">{sectionTitle}</span> — {sectionSubtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <span className="hidden xl:inline-block text-xs text-[#15803D] bg-[#F0FDF4] border border-emerald-200 rounded-md px-2.5 py-1.5 tabular-nums font-medium">
            {datasetSourceLabel}: <strong className="text-[#14532D]">{filteredCount.toLocaleString()}</strong> /{' '}
            {totalCount.toLocaleString()}
          </span>

          <button
            type="button"
            data-testid="back-to-upload-btn"
            onClick={onReturnToUpload}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-[#F0F9FF] hover:bg-[#E0F2FE] text-[#0369A1] px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors"
          >
            <UploadCloud className="w-3.5 h-3.5 text-[#0284C7]" />
            <span>Upload Files</span>
          </button>

          <button
            type="button"
            data-testid="toggle-filters-btn"
            onClick={onToggleFilters}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              filtersExpanded || activeFilterCount > 0
                ? 'border-[#EAB308] bg-[#FEF9C3] text-[#854D0E]'
                : 'border-amber-200 bg-[#FFFBEB] text-[#B45309] hover:bg-[#FEF3C7]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="font-bold text-[#DC2626] tabular-nums">({activeFilterCount})</span>
            )}
          </button>

          <button
            type="button"
            data-testid="topbar-export-pdf"
            onClick={onQuickExportPdf}
            disabled={exportingPdf || filteredCount === 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-50 text-white px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer shadow-xs"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>{exportingPdf ? 'Building PDF...' : 'Download PDF Report'}</span>
          </button>

          <button
            type="button"
            data-testid="topbar-export-excel"
            onClick={onQuickExportExcel}
            disabled={exportingExcel || filteredCount === 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 text-white px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{exportingExcel ? 'Building XLSX...' : 'Export Excel'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
