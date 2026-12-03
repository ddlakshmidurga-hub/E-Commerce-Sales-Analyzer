import { useRef, useState } from 'react';
import { Upload, CheckCircle2, FileText, Image as ImageIcon, RefreshCw } from 'lucide-react';
import type { UploadedFileMetadata } from '../../types/analytics';

interface ProjectInfoFilesViewProps {
  files: UploadedFileMetadata[];
  activeRawName: string;
  activeCleanName: string;
  onUploadFile: (file: File, targetRole: 'auto' | 'raw_csv' | 'clean_csv') => Promise<void>;
  onResetDefaultDatasets: () => void;
  uploadMessage: string | null;
  uploadError: string | null;
}

const REFERENCE_FIGURES: Array<{ title: string; file: string; caption: string }> = [
  {
    title: 'Original Excel Dashboard Layout',
    file: '/assets/aistudio/fig_excel_dashboard_8c402a0a.png',
    caption: 'Formula-driven Excel dashboard combining KPI cards and 4 analytical charts.',
  },
  {
    title: '8-Stage Project Methodology Pipeline',
    file: '/assets/aistudio/fig_project_pipeline_1c59825a.png',
    caption: 'Raw Sales Data → Inspection → 8-Step Cleaning → Descriptive Analysis → Formulas → Visualisation → Dashboard → Findings.',
  },
  {
    title: '6-Stage Data Science Workflow',
    file: '/assets/aistudio/fig_ds_workflow_1aa36a79.png',
    caption: 'Define Question → Collect Data → Clean & Prepare → Explore & Analyse → Visualise → Communicate.',
  },
  {
    title: 'Monthly Sales Revenue Trend (Notebook)',
    file: '/assets/aistudio/fig_monthly_trend_e68b493a.png',
    caption: 'Original Matplotlib figure showing Jan (120.6K) to Oct peak (225.2K).',
  },
  {
    title: 'Revenue by Product Category (Notebook)',
    file: '/assets/aistudio/fig_revenue_by_category_b8d231ef.png',
    caption: 'Electronics leading at Rs. 714.5K (32.30%) across 6 categories.',
  },
  {
    title: 'Orders by Product Category (Notebook)',
    file: '/assets/aistudio/fig_orders_by_category_5ef54c05.png',
    caption: 'Fashion leading transaction count with 231 orders.',
  },
  {
    title: 'Average Order Value by Category (Notebook)',
    file: '/assets/aistudio/fig_avg_order_by_category_1da12633.png',
    caption: 'Category AOV benchmarked against the Rs. 2,271 overall mean.',
  },
  {
    title: 'Revenue by Region (Notebook)',
    file: '/assets/aistudio/fig_revenue_by_region_9213d87b.png',
    caption: 'South (686.9K) and North (595.9K) driving 58% of total sales.',
  },
  {
    title: 'Orders by Payment Method (Notebook)',
    file: '/assets/aistudio/fig_orders_by_payment_19670961.png',
    caption: 'UPI dominating checkout volume with 391 orders (40.14%).',
  },
  {
    title: 'Order Revenue Distribution (Notebook)',
    file: '/assets/aistudio/fig_revenue_distribution_03539055.png',
    caption: 'Right-skewed histogram comparing Mean (2,271) vs. Median (1,528).',
  },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function ProjectInfoFilesView({
  files,
  activeRawName,
  activeCleanName,
  onUploadFile,
  onResetDefaultDatasets,
  uploadMessage,
  uploadError,
}: ProjectInfoFilesViewProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [targetRole, setTargetRole] = useState<'auto' | 'raw_csv' | 'clean_csv'>('auto');
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    try {
      for (const file of Array.from(fileList)) {
        await onUploadFile(file, targetRole);
      }
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6" data-testid="view-project">
      <section className="rounded-xl border border-blue-100 border-t-[3px] border-t-[#2563EB] bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-blue-50 pb-4">
          <div>
            <h2 className="text-lg font-bold text-[#0F2942]">
              Internship Report Reference — Chapter IV: E-Commerce Sales Performance Analysis
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Averixis Solutions Pvt. Ltd. · Data Science &amp; Analytics Internship (01 May 2026 – 01 Aug 2026)
            </p>
          </div>
          <a
            href="/assets/aistudio/INTERNSHIP_REPORT_31bad776.pdf"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-[#FEF2F2] hover:bg-[#FEE2E2] px-3.5 py-1.5 text-xs font-semibold text-[#DC2626] transition-colors"
          >
            <FileText className="w-3.5 h-3.5" />
            View Internship Report (PDF)
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="rounded-lg bg-[#EFF6FF]/70 border border-blue-100 border-t-[3px] border-t-[#2563EB] p-4 space-y-1">
            <div className="font-semibold text-[#2563EB]">Candidate &amp; Institution</div>
            <div className="font-bold text-[#0F2942]">Dondapati Lakshmi Durga</div>
            <div className="text-slate-600">Reg. No. 11523050316 · Guide: Mrs. P. Anitha</div>
            <div className="text-slate-600">B.Sc. Computer Science (Data Science)</div>
          </div>

          <div className="rounded-lg bg-[#F0F9FF]/80 border border-sky-100 border-t-[3px] border-t-[#0EA5E9] p-4 space-y-1">
            <div className="font-semibold text-[#0284C7]">Tools &amp; Deliverables</div>
            <div className="font-bold text-[#0F2942]">Python, Pandas, Matplotlib, Excel</div>
            <div className="text-slate-600">
              Interactive React + Plotly Web Dashboard plus full Python/Streamlit deliverables package (Ecommerce_Sales_Analytics/).
            </div>
          </div>

          <div className="rounded-lg bg-[#F0FDF4]/80 border border-emerald-100 border-t-[3px] border-t-[#16A34A] p-4 space-y-1">
            <div className="font-semibold text-[#16A34A]">Active Dataset Binding</div>
            <div className="text-slate-700">
              Clean Source: <strong className="text-[#14532D]">{activeCleanName}</strong>
            </div>
            <div className="text-slate-700">
              Raw Source: <strong className="text-[#0F2942]">{activeRawName}</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-blue-100 bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-[15px] font-semibold text-[#0F2942]">
              Dataset &amp; Project File Manager
            </h3>
            <p className="text-xs text-slate-500">
              Supports CSV, XLSX, XLS, IPYNB, PDF, PNG, JPG, and JPEG. Upload a replacement CSV or Excel workbook to recompute the entire dashboard live.
            </p>
          </div>
          <button
            type="button"
            onClick={onResetDefaultDatasets}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-[#FEFCE8] hover:bg-[#FEF9C3] px-3 py-1.5 text-xs font-semibold text-[#854D0E] cursor-pointer transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Restore Default Internship Datasets
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-sky-300 bg-[#F0F9FF]/75 p-4">
          <label className="text-xs font-semibold text-[#0C4A6E]">
            Import Role:
            <select
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value as 'auto' | 'raw_csv' | 'clean_csv')}
              className="ml-2 rounded-md border border-sky-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
            >
              <option value="auto">Auto-detect from file type</option>
              <option value="clean_csv">Load as Active Clean Dataset (CSV/XLSX)</option>
              <option value="raw_csv">Load as Raw Dataset &amp; Run Cleaning Pipeline</option>
            </select>
          </label>

          <input
            ref={inputRef}
            type="file"
            data-testid="file-upload-input"
            multiple
            accept=".csv,.xlsx,.xls,.ipynb,.pdf,.png,.jpg,.jpeg"
            onChange={(e) => handleFileChange(e.target.files)}
            className="hidden"
          />

          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-4 py-2 text-xs font-semibold cursor-pointer shadow-xs transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{uploading ? 'Processing File...' : 'Upload Project File'}</span>
          </button>
        </div>

        {uploadMessage && (
          <div className="rounded-lg border border-emerald-200 bg-[#F0FDF4] px-4 py-2.5 text-xs text-[#15803D] font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{uploadMessage}</span>
          </div>
        )}
        {uploadError && (
          <div className="rounded-lg border border-red-200 bg-[#FEF2F2] px-4 py-2.5 text-xs text-[#DC2626] font-medium">
            {uploadError}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-blue-200 bg-[#EFF6FF] uppercase text-[#1E3A8A]">
                <th className="py-2.5 px-3 text-left">File Name</th>
                <th className="py-2.5 px-3 text-left">Category</th>
                <th className="py-2.5 px-3 text-right">Size</th>
                <th className="py-2.5 px-3 text-left">Status</th>
                <th className="py-2.5 px-3 text-left">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-50 tabular-nums">
              {files.map((f) => (
                <tr key={f.id} className="hover:bg-[#F0F7FF]/70">
                  <td className="py-2 px-3 font-medium text-[#0F2942]">{f.name}</td>
                  <td className="py-2 px-3 text-[#0284C7] font-medium uppercase">{f.category}</td>
                  <td className="py-2 px-3 text-right">{formatBytes(f.sizeBytes)}</td>
                  <td className="py-2 px-3 font-semibold text-[#16A34A]">{f.status}</td>
                  <td className="py-2 px-3 text-slate-500">
                    {f.rowCount ? `${f.rowCount.toLocaleString()} rows × ${f.colCount ?? '-'} cols` : f.uploadedAt}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-xl border border-blue-100 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
            <ImageIcon className="w-4 h-4" />
          </span>
          <div>
            <h3 className="text-[15px] font-semibold text-[#0F2942]">
              Original Internship Report, Notebook &amp; Excel Figures
            </h3>
            <p className="text-xs text-slate-500">
              Supporting PNG visualizations rendered from Chapter IV and the Excel workbook.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {REFERENCE_FIGURES.map((fig) => (
            <figure
              key={fig.file}
              className="rounded-xl border border-blue-100 bg-[#F0F7FF]/55 p-3.5 space-y-2"
            >
              <figcaption className="text-xs font-semibold text-[#1E3A8A]">{fig.title}</figcaption>
              <img
                src={fig.file}
                alt={fig.title}
                loading="lazy"
                className="w-full rounded-lg border border-blue-100 bg-white object-contain"
              />
              <p className="text-[11px] text-slate-600">{fig.caption}</p>
            </figure>
          ))}
        </div>
      </section>
    </div>
  );
}
