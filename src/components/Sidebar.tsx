import {
  LayoutDashboard,
  Package,
  Layers,
  CalendarRange,
  MapPin,
  CreditCard,
  Percent,
  Sparkles,
  CheckCircle2,
  Lightbulb,
  Download,
  FolderOpen,
  FileCode2,
  UploadCloud,
  X,
} from 'lucide-react';
import type { ReactNode } from 'react';

export type NavSectionId =
  | 'overview'
  | 'code_audit'
  | 'products'
  | 'categories'
  | 'time'
  | 'regions'
  | 'payments'
  | 'discounts'
  | 'cleaning'
  | 'validation'
  | 'insights'
  | 'exports'
  | 'project';

export interface NavItem {
  id: NavSectionId;
  label: string;
  group: 'Analytics' | 'Data & Quality' | 'Reporting';
  icon: ReactNode;
  iconColor: string;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview Dashboard', group: 'Analytics', icon: <LayoutDashboard className="w-4 h-4" />, iconColor: 'text-[#2563EB]' },
  { id: 'products', label: 'Product Analysis', group: 'Analytics', icon: <Package className="w-4 h-4" />, iconColor: 'text-[#0EA5E9]' },
  { id: 'categories', label: 'Category Analysis', group: 'Analytics', icon: <Layers className="w-4 h-4" />, iconColor: 'text-[#16A34A]' },
  { id: 'time', label: 'Time-Based Analysis', group: 'Analytics', icon: <CalendarRange className="w-4 h-4" />, iconColor: 'text-[#CA8A04]' },
  { id: 'regions', label: 'Region Analysis', group: 'Analytics', icon: <MapPin className="w-4 h-4" />, iconColor: 'text-[#EF4444]' },
  { id: 'payments', label: 'Payment Methods', group: 'Analytics', icon: <CreditCard className="w-4 h-4" />, iconColor: 'text-[#7C3AED]' },
  { id: 'discounts', label: 'Discount & Pricing', group: 'Analytics', icon: <Percent className="w-4 h-4" />, iconColor: 'text-[#EA580C]' },
  { id: 'code_audit', label: 'Code & Execution Audit', group: 'Data & Quality', icon: <FileCode2 className="w-4 h-4" />, iconColor: 'text-[#2563EB]' },
  { id: 'cleaning', label: 'Data Cleaning Pipeline', group: 'Data & Quality', icon: <Sparkles className="w-4 h-4" />, iconColor: 'text-[#0EA5E9]' },
  { id: 'validation', label: 'Data Validation', group: 'Data & Quality', icon: <CheckCircle2 className="w-4 h-4" />, iconColor: 'text-[#16A34A]' },
  { id: 'insights', label: 'Insights & Strategy', group: 'Reporting', icon: <Lightbulb className="w-4 h-4" />, iconColor: 'text-[#EAB308]' },
  { id: 'exports', label: 'Exports & PDF Report', group: 'Reporting', icon: <Download className="w-4 h-4" />, iconColor: 'text-[#DC2626]' },
  { id: 'project', label: 'Project Info & Files', group: 'Reporting', icon: <FolderOpen className="w-4 h-4" />, iconColor: 'text-[#0D9488]' },
];

interface SidebarProps {
  activeSection: NavSectionId;
  onSelect: (id: NavSectionId) => void;
  onReturnToUpload: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  cleanRowCount: number;
  filteredRowCount: number;
}

export function Sidebar({
  activeSection,
  onSelect,
  onReturnToUpload,
  mobileOpen,
  onCloseMobile,
  cleanRowCount,
  filteredRowCount,
}: SidebarProps) {
  const groups: Array<NavItem['group']> = ['Analytics', 'Data & Quality', 'Reporting'];

  const navContent = (
    <div className="flex flex-col h-full bg-white border-r border-blue-100">
      <div className="h-1 bg-gradient-to-r from-[#2563EB] via-[#0EA5E9] via-[#16A34A] via-[#EAB308] to-[#EF4444]" />
      <div className="px-5 py-4 border-b border-blue-100 flex items-center justify-between gap-2 bg-gradient-to-br from-white to-[#EFF6FF]">
        <div>
          <div className="text-sm font-bold text-[#0F2942] leading-tight">E-Commerce Sales</div>
          <div className="text-xs font-semibold text-[#0284C7] mt-0.5">Performance Analytics</div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="lg:hidden p-1.5 rounded-md text-slate-500 hover:bg-blue-50"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="px-3 pt-3">
        <button
          type="button"
          onClick={() => {
            onReturnToUpload();
            onCloseMobile();
          }}
          className="w-full flex items-center justify-center gap-2 rounded-lg border border-sky-200 bg-[#F0F9FF] hover:bg-[#E0F2FE] hover:border-[#0EA5E9] px-3 py-2 text-xs font-semibold text-[#0369A1] cursor-pointer transition-colors"
        >
          <UploadCloud className="w-3.5 h-3.5 text-[#0284C7]" />
          <span>Upload New Files</span>
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-5" aria-label="Dashboard sections">
        {groups.map((group) => (
          <div key={group}>
            <div className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {group}
            </div>
            <ul className="space-y-0.5">
              {NAV_ITEMS.filter((i) => i.group === group).map((item) => {
                const isActive = item.id === activeSection;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      data-testid={`nav-${item.id}`}
                      onClick={() => {
                        onSelect(item.id);
                        onCloseMobile();
                      }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer text-left ${
                        isActive
                          ? 'bg-gradient-to-r from-[#2563EB] to-[#0EA5E9] text-white shadow-xs'
                          : 'text-slate-700 hover:bg-[#EFF6FF] hover:text-[#1D4ED8]'
                      }`}
                    >
                      <span className={isActive ? 'text-white' : item.iconColor}>{item.icon}</span>
                      <span className="truncate">{item.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="p-4 border-t border-blue-100 bg-gradient-to-r from-[#EFF6FF] to-[#F0FDF4] text-xs text-slate-700 space-y-1">
        <div className="flex justify-between">
          <span className="font-medium">Active Rows</span>
          <span className="font-bold text-[#16A34A] tabular-nums">
            {filteredRowCount.toLocaleString()} / {cleanRowCount.toLocaleString()}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-[260px] shrink-0 h-screen sticky top-0">
        {navContent}
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-[270px] max-w-[85vw] h-full z-10 shadow-xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
