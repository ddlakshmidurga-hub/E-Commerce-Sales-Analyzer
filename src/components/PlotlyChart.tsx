import { useEffect, useRef } from 'react';
import Plotly from 'plotly.js-dist-min';
import { Download } from 'lucide-react';

export const CHART_PALETTE = [
  '#2563EB', // Blue
  '#0EA5E9', // Light Blue
  '#16A34A', // Green
  '#EAB308', // Yellow
  '#EF4444', // Red
  '#7C3AED', // Violet
  '#0D9488', // Teal
  '#F97316', // Orange
];

interface PlotlyChartProps {
  title: string;
  subtitle?: string;
  data: Array<Record<string, unknown>>;
  layout?: Record<string, unknown>;
  height?: number;
  exportFilename?: string;
  testId?: string;
}

export function PlotlyChart({
  title,
  subtitle,
  data,
  layout = {},
  height = 340,
  exportFilename,
  testId,
}: PlotlyChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const mergedLayout: Record<string, unknown> = {
      autosize: true,
      height,
      margin: { t: 24, r: 20, b: 48, l: 64 },
      paper_bgcolor: '#FFFFFF',
      plot_bgcolor: '#FFFFFF',
      font: {
        family: "'DM Sans', system-ui, sans-serif",
        size: 12,
        color: '#334155',
      },
      hoverlabel: {
        bgcolor: '#0F2942',
        bordercolor: '#0EA5E9',
        font: { color: '#FFFFFF', size: 12, family: "'DM Sans', sans-serif" },
      },
      xaxis: {
        gridcolor: '#E0F2FE',
        zerolinecolor: '#BAE6FD',
        linecolor: '#CBD5E1',
        automargin: true,
        ...((layout.xaxis as Record<string, unknown>) ?? {}),
      },
      yaxis: {
        gridcolor: '#E0F2FE',
        zerolinecolor: '#BAE6FD',
        linecolor: '#CBD5E1',
        automargin: true,
        ...((layout.yaxis as Record<string, unknown>) ?? {}),
      },
      ...layout,
    };

    if (layout.xaxis) {
      mergedLayout.xaxis = {
        gridcolor: '#E0F2FE',
        zerolinecolor: '#BAE6FD',
        linecolor: '#CBD5E1',
        automargin: true,
        ...(layout.xaxis as Record<string, unknown>),
      };
    }
    if (layout.yaxis) {
      mergedLayout.yaxis = {
        gridcolor: '#E0F2FE',
        zerolinecolor: '#BAE6FD',
        linecolor: '#CBD5E1',
        automargin: true,
        ...(layout.yaxis as Record<string, unknown>),
      };
    }

    const config: Record<string, unknown> = {
      responsive: true,
      displaylogo: false,
      modeBarButtonsToRemove: ['lasso2d', 'select2d', 'autoScale2d'],
      toImageButtonOptions: {
        format: 'png',
        filename: exportFilename ?? title.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
        height: Math.max(height, 480),
        width: 960,
        scale: 2,
      },
    };

    Plotly.react(el, data, mergedLayout, config);

    const observer = new ResizeObserver(() => {
      if (containerRef.current) {
        Plotly.Plots.resize(containerRef.current);
      }
    });
    observer.observe(el);

    return () => {
      observer.disconnect();
    };
  }, [data, layout, height, title, exportFilename]);

  useEffect(() => {
    const el = containerRef.current;
    return () => {
      if (el) {
        Plotly.purge(el);
      }
    };
  }, []);

  const handleDownloadPng = () => {
    if (!containerRef.current) return;
    Plotly.downloadImage(containerRef.current, {
      format: 'png',
      filename: exportFilename ?? title.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
      width: 1080,
      height: Math.max(height, 520),
    });
  };

  return (
    <section
      data-testid={testId}
      className="rounded-xl border border-blue-100 bg-white p-5 shadow-xs flex flex-col hover:shadow-sm transition-shadow"
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        <div>
          <h3 className="text-[15px] font-semibold text-[#0F2942] leading-snug">{title}</h3>
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
        <button
          type="button"
          onClick={handleDownloadPng}
          title="Download chart as PNG"
          className="inline-flex items-center gap-1.5 rounded-md border border-sky-200 bg-[#F0F9FF] px-2.5 py-1 text-xs font-medium text-[#0284C7] hover:bg-[#E0F2FE] hover:text-[#1D4ED8] transition-colors shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          PNG
        </button>
      </div>
      <div ref={containerRef} className="w-full" style={{ minHeight: `${height}px` }} />
    </section>
  );
}
