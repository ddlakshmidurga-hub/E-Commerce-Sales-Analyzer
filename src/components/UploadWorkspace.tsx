import { useRef } from 'react';
import {
  FileCode2,
  Database,
  Sparkles,
  Upload,
  ArrowRight,
  CheckCircle2,
  FolderKanban,
  FileDown,
} from 'lucide-react';
import type {
  CleaningResult,
  CleanSalesRecord,
  RawSalesRecord,
  SourceCodeAnalysis,
} from '../types/analytics';

interface UploadWorkspaceProps {
  sourceAnalysis: SourceCodeAnalysis | null;
  rawRows: RawSalesRecord[];
  rawFileName: string;
  cleanRows: CleanSalesRecord[];
  cleanFileName: string;
  cleaningResult: CleaningResult | null;
  uploadError: string | null;
  loadingDefaults: boolean;
  onSelectSourceFile: (file: File) => Promise<void>;
  onSelectRawFile: (file: File) => Promise<void>;
  onSelectCleanFile: (file: File) => Promise<void>;
  onLoadSampleBundle: () => Promise<void>;
  onGenerateDashboard: () => void;
}

export function UploadWorkspace({
  sourceAnalysis,
  rawRows,
  rawFileName,
  cleanRows,
  cleanFileName,
  cleaningResult,
  uploadError,
  loadingDefaults,
  onSelectSourceFile,
  onSelectRawFile,
  onSelectCleanFile,
  onLoadSampleBundle,
  onGenerateDashboard,
}: UploadWorkspaceProps) {
  const sourceInputRef = useRef<HTMLInputElement | null>(null);
  const rawInputRef = useRef<HTMLInputElement | null>(null);
  const cleanInputRef = useRef<HTMLInputElement | null>(null);

  const canGenerate = cleanRows.length > 0 || rawRows.length > 0;
  const totalCleanRevenue = cleanRows.reduce((s, r) => s + r.Revenue, 0);

  return (
    <div
      data-testid="upload-workspace"
      className="min-h-screen bg-gradient-to-br from-[#EFF6FF] via-[#F8FBFF] to-[#E0F2FE] text-[#0F172A] flex flex-col"
    >
      {/* Top Studio Header */}
      <header className="bg-white border-b border-blue-100">
        <div className="h-1.5 bg-gradient-to-r from-[#2563EB] via-[#0EA5E9] via-[#16A34A] via-[#EAB308] to-[#EF4444]" />
        <div className="px-6 py-4 max-w-[1280px] mx-auto flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-[#0F2942]">
              E-Commerce Sales Performance Analytics Dashboard
            </h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Upload your source code, raw dataset, and cleaned dataset to generate vibrant interactive visualizations and a complete PDF execution report.
            </p>
          </div>
          <button
            type="button"
            data-testid="load-sample-bundle-btn"
            disabled={loadingDefaults}
            onClick={onLoadSampleBundle}
            className="inline-flex items-center gap-2 rounded-lg border border-sky-200 bg-[#F0F9FF] hover:bg-[#E0F2FE] text-[#0369A1] px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-50 transition-colors"
          >
            <FolderKanban className="w-4 h-4 text-[#0284C7]" />
            <span>
              {loadingDefaults ? 'Loading Sample Files...' : 'Load Sample Internship Files'}
            </span>
          </button>
        </div>
      </header>

      <main className="flex-1 px-6 py-8">
        <div className="max-w-[1280px] mx-auto space-y-6">
          {uploadError && (
            <div className="rounded-xl border border-red-200 bg-[#FEF2F2] px-4 py-3 text-xs font-medium text-[#DC2626]">
              {uploadError}
            </div>
          )}

          {/* 3-Step Upload Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Slot 1: Source Code — Blue Accent */}
            <section
              data-testid="upload-card-source"
              className="rounded-xl border border-blue-100 border-t-[3px] border-t-[#2563EB] bg-white p-6 shadow-xs flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center gap-2.5 text-sm font-bold text-[#0F2942]">
                    <span className="w-8 h-8 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
                      <FileCode2 className="w-4 h-4" />
                    </span>
                    <span>1. Upload Source Code</span>
                  </div>
                  {sourceAnalysis && <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Upload your Jupyter Notebook (.ipynb) or Python script (.py) to inspect the exact data-cleaning rules, formulas, and analytical steps performed.
                </p>

                <input
                  ref={sourceInputRef}
                  type="file"
                  data-testid="input-source-code"
                  accept=".ipynb,.py,.sql,.js,.ts,.txt"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onSelectSourceFile(f);
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => sourceInputRef.current?.click()}
                  className="w-full rounded-lg border border-dashed border-blue-300 bg-[#EFF6FF] hover:bg-[#DBEAFE] hover:border-[#2563EB] py-4 px-3 text-xs font-semibold text-[#1D4ED8] flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Upload className="w-4 h-4 text-[#2563EB]" />
                  <span>{sourceAnalysis ? 'Replace Source Code File' : 'Select .ipynb or .py File'}</span>
                </button>
              </div>

              {sourceAnalysis ? (
                <div className="rounded-lg bg-[#F0F9FF] border border-sky-200 p-3.5 text-xs space-y-1.5">
                  <div className="font-semibold text-[#0F2942] truncate">{sourceAnalysis.fileName}</div>
                  <div className="text-slate-600 tabular-nums">
                    {sourceAnalysis.fileType} · {sourceAnalysis.codeCells} cells ·{' '}
                    {sourceAnalysis.totalLines} lines
                  </div>
                  <div className="text-slate-600">
                    Libraries:{' '}
                    <span className="font-semibold text-[#2563EB]">
                      {sourceAnalysis.libraries.join(', ') || 'Standard'}
                    </span>
                  </div>
                  <div className="text-[#16A34A] font-semibold tabular-nums">
                    {sourceAnalysis.operations.length} operations detected
                  </div>
                </div>
              ) : (
                <div className="rounded-lg bg-[#F8FAFC] border border-slate-200 p-3.5 text-xs text-slate-400">
                  No source code uploaded yet.
                </div>
              )}
            </section>

            {/* Slot 2: Raw Dataset — Yellow & Red Accent */}
            <section
              data-testid="upload-card-raw"
              className="rounded-xl border border-blue-100 border-t-[3px] border-t-[#EAB308] bg-white p-6 shadow-xs flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center gap-2.5 text-sm font-bold text-[#0F2942]">
                    <span className="w-8 h-8 rounded-lg bg-[#FEF9C3] text-[#CA8A04] flex items-center justify-center">
                      <Database className="w-4 h-4" />
                    </span>
                    <span>2. Upload Raw Dataset</span>
                  </div>
                  {rawRows.length > 0 && <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Upload the original uncleaned dataset (.csv, .xlsx, .xls) to detect duplicates, missing values, mixed date formats, and label inconsistencies.
                </p>

                <input
                  ref={rawInputRef}
                  type="file"
                  data-testid="input-raw-dataset"
                  accept=".csv,.xlsx,.xls"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onSelectRawFile(f);
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => rawInputRef.current?.click()}
                  className="w-full rounded-lg border border-dashed border-amber-300 bg-[#FEFCE8] hover:bg-[#FEF9C3] hover:border-[#EAB308] py-4 px-3 text-xs font-semibold text-[#A16207] flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Upload className="w-4 h-4 text-[#CA8A04]" />
                  <span>{rawRows.length > 0 ? 'Replace Raw Dataset' : 'Select Raw CSV / Excel'}</span>
                </button>
              </div>

              {rawRows.length > 0 && cleaningResult ? (
                <div className="rounded-lg bg-[#FEF2F2] border border-red-200 p-3.5 text-xs space-y-1.5">
                  <div className="font-semibold text-[#7F1D1D] truncate">{rawFileName}</div>
                  <div className="text-slate-700 tabular-nums">
                    {cleaningResult.inspection.rawRows.toLocaleString()} rows ×{' '}
                    {cleaningResult.inspection.rawCols} columns
                  </div>
                  <div className="text-slate-700 tabular-nums">
                    Issues found: {cleaningResult.inspection.rawDuplicates} duplicates ·{' '}
                    {cleaningResult.missingValuesBefore} blanks
                  </div>
                  <div className="text-[#DC2626] font-semibold tabular-nums">
                    {cleaningResult.rowsRemoved} invalid rows flagged for removal
                  </div>
                </div>
              ) : (
                <div className="rounded-lg bg-[#F8FAFC] border border-slate-200 p-3.5 text-xs text-slate-400">
                  No raw dataset uploaded yet.
                </div>
              )}
            </section>

            {/* Slot 3: Cleaned Dataset — Green Accent */}
            <section
              data-testid="upload-card-clean"
              className="rounded-xl border border-blue-100 border-t-[3px] border-t-[#16A34A] bg-white p-6 shadow-xs flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center gap-2.5 text-sm font-bold text-[#0F2942]">
                    <span className="w-8 h-8 rounded-lg bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center">
                      <Sparkles className="w-4 h-4" />
                    </span>
                    <span>3. Upload Cleaned Dataset</span>
                  </div>
                  {cleanRows.length > 0 && <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Upload your prepared clean dataset (.csv, .xlsx, .xls). If omitted while a Raw Dataset is provided, the 8-step pipeline generates it automatically.
                </p>

                <input
                  ref={cleanInputRef}
                  type="file"
                  data-testid="input-clean-dataset"
                  accept=".csv,.xlsx,.xls"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onSelectCleanFile(f);
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => cleanInputRef.current?.click()}
                  className="w-full rounded-lg border border-dashed border-emerald-300 bg-[#F0FDF4] hover:bg-[#DCFCE7] hover:border-[#16A34A] py-4 px-3 text-xs font-semibold text-[#15803D] flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Upload className="w-4 h-4 text-[#16A34A]" />
                  <span>
                    {cleanRows.length > 0 ? 'Replace Cleaned Dataset' : 'Select Clean CSV / Excel'}
                  </span>
                </button>
              </div>

              {cleanRows.length > 0 ? (
                <div className="rounded-lg bg-[#F0FDF4] border border-emerald-200 p-3.5 text-xs space-y-1.5">
                  <div className="font-semibold text-[#14532D] truncate">{cleanFileName}</div>
                  <div className="text-slate-700 tabular-nums">
                    {cleanRows.length.toLocaleString()} validated orders
                  </div>
                  <div className="text-slate-700 tabular-nums">
                    Computed Revenue: Rs.{' '}
                    {totalCleanRevenue.toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </div>
                  <div className="text-[#16A34A] font-semibold">Ready for visualization &amp; PDF export</div>
                </div>
              ) : (
                <div className="rounded-lg bg-[#F8FAFC] border border-slate-200 p-3.5 text-xs text-slate-400">
                  No cleaned dataset uploaded yet.
                </div>
              )}
            </section>
          </div>

          {/* Generate Action Bar */}
          <section className="rounded-xl border border-sky-200 bg-gradient-to-r from-white via-[#F0F9FF] to-[#EFF6FF] p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-[#0F2942]">
                Analyze Inputs &amp; Generate Interactive Dashboard
              </h2>
              <p className="text-xs text-slate-600">
                Inspects the uploaded source code operations, reconciles Raw vs. Cleaned data, builds interactive multi-color Plotly charts, and unlocks the downloadable PDF audit report.
              </p>
            </div>
            <button
              type="button"
              data-testid="analyze-generate-btn"
              disabled={!canGenerate}
              onClick={onGenerateDashboard}
              className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#2563EB] to-[#0EA5E9] hover:from-[#1D4ED8] hover:to-[#0284C7] disabled:opacity-40 text-white px-6 py-3 text-sm font-semibold cursor-pointer transition-all shadow-xs"
            >
              <span>Analyze &amp; Generate Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </section>

          {/* Preview of What Will Be Analyzed & Included in PDF */}
          <section className="rounded-xl border border-blue-100 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2 mb-3">
              <FileDown className="w-4 h-4 text-[#DC2626]" />
              <h3 className="text-sm font-semibold text-[#0F2942]">
                What the Generated Dashboard &amp; PDF Report Will Include
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-600">
              <div className="rounded-lg bg-[#F0F9FF] border border-sky-200 border-t-2 border-t-[#0EA5E9] p-3.5 space-y-1">
                <div className="font-semibold text-[#0369A1]">1. Source Code Execution Audit</div>
                <p>
                  Extracts imported libraries, columns referenced, and every cleaning/grouping operation performed inside your uploaded .ipynb or .py script.
                </p>
              </div>
              <div className="rounded-lg bg-[#F0FDF4] border border-emerald-200 border-t-2 border-t-[#16A34A] p-3.5 space-y-1">
                <div className="font-semibold text-[#15803D]">2. Interactive Visualizations</div>
                <p>
                  Generates Overview KPIs, Product, Category, Time-Series, Regional, Payment, and Discount charts with dynamic global filters.
                </p>
              </div>
              <div className="rounded-lg bg-[#FEF2F2] border border-red-200 border-t-2 border-t-[#EF4444] p-3.5 space-y-1">
                <div className="font-semibold text-[#DC2626]">3. Downloadable PDF Report</div>
                <p>
                  One-click PDF export summarizing what the code performed, cleaning step counts, embedded dashboard charts, data tables, and recommendations.
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
