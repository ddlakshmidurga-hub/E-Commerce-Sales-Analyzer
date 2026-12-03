import { FileDown, FileCode2, CheckCircle2, AlertCircle } from 'lucide-react';
import { KpiCard } from '../KpiCard';
import type { CleaningResult, SourceCodeAnalysis } from '../../types/analytics';

interface CodeAuditViewProps {
  sourceAnalysis: SourceCodeAnalysis | null;
  cleaningResult: CleaningResult | null;
  rawFileName: string;
  cleanFileName: string;
  cleanRowCount: number;
  onDownloadPdf: () => void;
  exportingPdf: boolean;
}

export function CodeAuditView({
  sourceAnalysis,
  cleaningResult,
  rawFileName,
  cleanFileName,
  cleanRowCount,
  onDownloadPdf,
  exportingPdf,
}: CodeAuditViewProps) {
  const narrativeTints = [
    'border-blue-100 bg-[#EFF6FF]/65 text-[#0F2942]',
    'border-sky-100 bg-[#F0F9FF]/75 text-[#0C4A6E]',
    'border-emerald-100 bg-[#F0FDF4]/75 text-[#14532D]',
    'border-amber-200 bg-[#FEFCE8]/75 text-[#713F12]',
  ];

  return (
    <div className="space-y-6" data-testid="view-code-audit">
      <section className="rounded-xl border border-blue-100 border-t-[3px] border-t-[#2563EB] bg-white p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-[#0F2942]">
            Uploaded Source Code &amp; Execution Audit
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Exact breakdown of operations extracted from your uploaded code and verified across {rawFileName || 'Raw Data'} → {cleanFileName}.
          </p>
        </div>
        <button
          type="button"
          data-testid="audit-download-pdf-btn"
          disabled={exportingPdf}
          onClick={onDownloadPdf}
          className="inline-flex items-center gap-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-50 text-white px-4 py-2 text-xs font-semibold cursor-pointer shadow-xs transition-colors"
        >
          <FileDown className="w-4 h-4" />
          <span>{exportingPdf ? 'Generating PDF Report...' : 'Download Full PDF Report'}</span>
        </button>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          accent="blue"
          label="Uploaded Source Code"
          value={sourceAnalysis ? sourceAnalysis.fileName : 'Not Uploaded'}
          sublabel={
            sourceAnalysis
              ? `${sourceAnalysis.codeCells} code cell(s) · ${sourceAnalysis.totalLines} lines`
              : 'Upload .ipynb or .py to inspect code'
          }
          icon={<FileCode2 className="w-4 h-4" />}
        />
        <KpiCard
          accent="green"
          label="Operations Extracted"
          value={sourceAnalysis ? String(sourceAnalysis.operations.length) : '0'}
          sublabel={
            sourceAnalysis
              ? `${sourceAnalysis.operations.filter((o) => o.alignmentStatus === 'Verified in Data').length} verified against datasets`
              : 'No code analyzed'
          }
        />
        <KpiCard
          accent="yellow"
          label="Raw Dataset Rows"
          value={cleaningResult ? cleaningResult.inspection.rawRows.toLocaleString() : 'N/A'}
          sublabel={
            cleaningResult
              ? `${cleaningResult.rowsRemoved} removed · ${cleaningResult.totalValuesCorrected} fixed`
              : 'No raw dataset attached'
          }
        />
        <KpiCard
          accent="lightblue"
          label="Active Clean Records"
          value={cleanRowCount.toLocaleString()}
          sublabel={cleanFileName}
        />
      </div>

      {sourceAnalysis ? (
        <>
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <section className="xl:col-span-2 rounded-xl border border-blue-100 bg-white p-5 shadow-xs space-y-3">
              <h3 className="text-[15px] font-semibold text-[#0F2942]">
                What the Source Code Performed
              </h3>
              <ul className="space-y-2 text-xs">
                {sourceAnalysis.narrativeSummary.map((line, i) => (
                  <li
                    key={i}
                    className={`rounded-lg border p-3 font-medium ${narrativeTints[i % narrativeTints.length]}`}
                  >
                    {line}
                  </li>
                ))}
              </ul>
              {sourceAnalysis.headings.length > 0 && (
                <div className="pt-2">
                  <div className="text-xs font-semibold text-[#0284C7] uppercase mb-1.5">
                    Notebook / Script Section Headings
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-700">
                    {sourceAnalysis.headings.map((h) => (
                      <div key={h} className="truncate">
                        • {h}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            <section className="rounded-xl border border-blue-100 border-t-[3px] border-t-[#0EA5E9] bg-white p-5 shadow-xs space-y-3">
              <h3 className="text-[15px] font-semibold text-[#0F2942]">
                Detected Libraries &amp; Columns
              </h3>
              <div>
                <div className="text-xs font-semibold text-[#2563EB] uppercase mb-1">Libraries</div>
                <div className="text-xs text-[#1E3A8A] font-semibold leading-relaxed">
                  {sourceAnalysis.libraries.length > 0
                    ? sourceAnalysis.libraries.join(', ')
                    : 'No external Python imports detected'}
                </div>
              </div>
              <div className="pt-2 border-t border-blue-50">
                <div className="text-xs font-semibold text-[#15803D] uppercase mb-1">
                  Columns Referenced in Code
                </div>
                <div className="text-xs text-slate-700 font-mono leading-relaxed">
                  {sourceAnalysis.referencedColumns.length > 0
                    ? sourceAnalysis.referencedColumns.join(', ')
                    : 'Generic column access'}
                </div>
              </div>
            </section>
          </div>

          <section className="rounded-xl border border-blue-100 bg-white p-5 shadow-xs">
            <h3 className="text-[15px] font-semibold text-[#0F2942] mb-1">
              Step-by-Step Source Code Operations Matrix
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Every cleaning, transformation, statistical, and aggregation operation found in {sourceAnalysis.fileName}.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse" data-testid="code-operations-table">
                <thead>
                  <tr className="border-b border-blue-200 bg-[#EFF6FF] uppercase text-[#1E3A8A]">
                    <th className="py-2.5 px-3 text-left">Stage</th>
                    <th className="py-2.5 px-3 text-left">Operation Performed</th>
                    <th className="py-2.5 px-3 text-left">Code Evidence</th>
                    <th className="py-2.5 px-3 text-left">Location</th>
                    <th className="py-2.5 px-3 text-left">Verification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-blue-50">
                  {sourceAnalysis.operations.map((op, i) => (
                    <tr key={`${op.stage}-${i}`} className="hover:bg-[#F0F7FF]/70">
                      <td className="py-2.5 px-3 font-semibold text-[#1D4ED8] whitespace-nowrap">
                        {op.stage}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700">{op.operation}</td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600 max-w-md truncate">
                        {op.evidence}
                      </td>
                      <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">{op.cellOrLine}</td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            op.alignmentStatus === 'Verified in Data'
                              ? 'text-[#16A34A]'
                              : op.alignmentStatus === 'Code Logic'
                                ? 'text-[#0284C7]'
                                : 'text-[#CA8A04]'
                          }`}
                        >
                          {op.alignmentStatus === 'Verified in Data' ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <AlertCircle className="w-3.5 h-3.5" />
                          )}
                          {op.alignmentStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-xl border border-blue-100 bg-white p-5 shadow-xs space-y-2">
            <h3 className="text-[15px] font-semibold text-[#0F2942]">
              Source Code Preview (First 4,000 chars)
            </h3>
            <pre className="rounded-lg border border-sky-400/30 bg-[#0F2942] text-sky-50 p-4 text-[11px] font-mono overflow-x-auto max-h-80 leading-relaxed">
              {sourceAnalysis.rawSnippet}
            </pre>
          </section>
        </>
      ) : (
        <section className="rounded-xl border border-blue-100 bg-white p-8 text-center text-sm text-slate-600">
          No source code file was uploaded in this session. Click &ldquo;Upload New Files&rdquo; in the top bar to attach a .ipynb or .py script.
        </section>
      )}
    </div>
  );
}
