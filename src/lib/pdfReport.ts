import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  AnalyticsSummary,
  AutomatedInsightsResult,
  CleaningResult,
  SourceCodeAnalysis,
  ValidationRow,
} from '../types/analytics.ts';
import { formatINR } from './analyticsEngine.ts';

export interface PdfChartImage {
  title: string;
  dataUrl: string;
}

export interface PdfReportInput {
  analytics: AnalyticsSummary;
  insights: AutomatedInsightsResult;
  sourceAnalysis: SourceCodeAnalysis | null;
  cleaningResult: CleaningResult | null;
  validationRows: ValidationRow[];
  rawFileName: string;
  cleanFileName: string;
  activeFilterCount: number;
  chartImages?: PdfChartImage[];
}

const NAVY: [number, number, number] = [31, 78, 121];
const DARK_NAVY: [number, number, number] = [15, 41, 66];
const AMBER: [number, number, number] = [197, 90, 17];
const SLATE_BG: [number, number, number] = [248, 250, 252];

export async function renderDashboardChartsForPdf(
  analytics: AnalyticsSummary
): Promise<PdfChartImage[]> {
  if (typeof window === 'undefined') return [];
  try {
    const Plotly = (await import('plotly.js-dist-min')).default;
    const charts: PdfChartImage[] = [];

    const pdfPalette = [
      '#2563EB',
      '#0EA5E9',
      '#16A34A',
      '#EAB308',
      '#EF4444',
      '#7C3AED',
      '#0D9488',
      '#F97316',
    ];

    const specs: Array<{
      title: string;
      data: Array<Record<string, unknown>>;
      layout: Record<string, unknown>;
    }> = [
      {
        title: 'Monthly Sales Revenue Trend',
        data: [
          {
            type: 'scatter',
            mode: 'lines+markers',
            fill: 'tozeroy',
            fillcolor: 'rgba(14, 165, 233, 0.14)',
            x: analytics.byMonth.map((m) => m.label),
            y: analytics.byMonth.map((m) => m.revenue),
            line: { color: '#2563EB', width: 3 },
            marker: { color: '#16A34A', size: 7, line: { color: '#FFFFFF', width: 1.5 } },
          },
        ],
        layout: {
          title: { text: 'Monthly Sales Revenue Trend', font: { size: 14, color: '#0F2942' } },
          margin: { t: 44, r: 24, b: 56, l: 64 },
          paper_bgcolor: '#FFFFFF',
          plot_bgcolor: '#FFFFFF',
          yaxis: { title: { text: 'Revenue (Rs.)' }, gridcolor: '#E0F2FE' },
          xaxis: { gridcolor: '#E0F2FE' },
        },
      },
      {
        title: 'Total Revenue by Product Category',
        data: [
          {
            type: 'bar',
            x: analytics.byCategory.map((c) => c.key),
            y: analytics.byCategory.map((c) => c.revenue),
            marker: { color: analytics.byCategory.map((_, i) => pdfPalette[i % pdfPalette.length]) },
            text: analytics.byCategory.map((c) => `${c.revenueSharePct}%`),
            textposition: 'outside',
          },
        ],
        layout: {
          title: { text: 'Total Revenue by Product Category', font: { size: 14, color: '#0F2942' } },
          margin: { t: 44, r: 24, b: 68, l: 64 },
          paper_bgcolor: '#FFFFFF',
          plot_bgcolor: '#FFFFFF',
          yaxis: { title: { text: 'Revenue (Rs.)' }, gridcolor: '#E0F2FE' },
        },
      },
      {
        title: 'Top 10 Revenue-Generating Products',
        data: [
          {
            type: 'bar',
            orientation: 'h',
            y: [...analytics.top10Products].reverse().map((p) => p.key),
            x: [...analytics.top10Products].reverse().map((p) => p.revenue),
            marker: {
              color: [...analytics.top10Products]
                .reverse()
                .map((_, i) => pdfPalette[i % pdfPalette.length]),
            },
          },
        ],
        layout: {
          title: { text: 'Top 10 Revenue Products', font: { size: 14, color: '#0F2942' } },
          margin: { t: 44, r: 24, b: 44, l: 145 },
          paper_bgcolor: '#FFFFFF',
          plot_bgcolor: '#FFFFFF',
          xaxis: { title: { text: 'Revenue (Rs.)' }, gridcolor: '#E0F2FE' },
        },
      },
      {
        title: 'Revenue by Region & Payment Share',
        data: [
          {
            type: 'bar',
            x: analytics.byRegion.map((r) => r.key),
            y: analytics.byRegion.map((r) => r.revenue),
            marker: { color: analytics.byRegion.map((_, i) => pdfPalette[i % pdfPalette.length]) },
            text: analytics.byRegion.map((r) => `${r.revenueSharePct}%`),
            textposition: 'outside',
          },
        ],
        layout: {
          title: { text: 'Total Revenue by Region', font: { size: 14, color: '#0F2942' } },
          margin: { t: 44, r: 24, b: 48, l: 64 },
          paper_bgcolor: '#FFFFFF',
          plot_bgcolor: '#FFFFFF',
          yaxis: { title: { text: 'Revenue (Rs.)' }, gridcolor: '#E0F2FE' },
        },
      },
    ];

    for (const spec of specs) {
      const dataUrl = await Plotly.toImage(
        { data: spec.data, layout: spec.layout },
        { format: 'png', width: 760, height: 420 }
      );
      charts.push({ title: spec.title, dataUrl });
    }
    return charts;
  } catch {
    return [];
  }
}

export function buildSalesPdfReport(input: PdfReportInput): Uint8Array {
  const {
    analytics,
    insights,
    sourceAnalysis,
    cleaningResult,
    validationRows,
    rawFileName,
    cleanFileName,
    activeFilterCount,
    chartImages = [],
  } = input;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  let y = 16;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 16) {
      doc.addPage();
      y = 16;
    }
  };

  const sectionHeading = (title: string, subtitle?: string) => {
    ensureSpace(18);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...DARK_NAVY);
    doc.text(title, margin, y);
    y += 1.5;
    doc.setDrawColor(...NAVY);
    doc.setLineWidth(0.5);
    doc.line(margin, y, pageWidth - margin, y);
    y += 4.5;
    if (subtitle) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(90, 102, 118);
      doc.text(subtitle, margin, y, { maxWidth: pageWidth - margin * 2 });
      y += 5;
    }
  };

  // Cover Header Banner
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, pageWidth, 30, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(255, 255, 255);
  doc.text('E-Commerce Sales Performance Analysis Report', margin, 13);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(224, 234, 246);
  doc.text(
    'Complete Execution Audit: Source Code Operations, Raw-to-Clean Preprocessing & Visual Analytics',
    margin,
    20
  );
  doc.setFontSize(8);
  doc.text(
    `Generated: ${new Date().toISOString().slice(0, 19).replace('T', ' ')} UTC  |  Scope: ${
      activeFilterCount > 0 ? `${activeFilterCount} active filter(s)` : 'Full Dataset'
    }`,
    margin,
    26
  );
  y = 38;

  // 1. Uploaded Inputs Summary
  sectionHeading(
    '1. Analyzed Input Artifacts',
    'Summary of the uploaded Source Code, Raw Dataset, and Cleaned Dataset processed for this report.'
  );

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Input Artifact', 'File Name', 'Dimensions / Size', 'Key Details']],
    body: [
      [
        'Source Code',
        sourceAnalysis ? sourceAnalysis.fileName : 'Not provided',
        sourceAnalysis
          ? `${sourceAnalysis.codeCells} code cell(s) / ${sourceAnalysis.totalLines} lines`
          : '—',
        sourceAnalysis
          ? `Libraries: ${sourceAnalysis.libraries.join(', ') || 'Standard'}`
          : 'Built-in analytical rules used',
      ],
      [
        'Raw Dataset',
        rawFileName || 'Not provided',
        cleaningResult
          ? `${cleaningResult.inspection.rawRows.toLocaleString()} rows × ${cleaningResult.inspection.rawCols} cols`
          : '—',
        cleaningResult
          ? `${cleaningResult.inspection.rawDuplicates} duplicates, ${cleaningResult.missingValuesBefore} blanks found`
          : 'No raw dataset attached',
      ],
      [
        'Cleaned Dataset',
        cleanFileName || 'Generated from Raw',
        `${analytics.kpis.totalOrders.toLocaleString()} active orders (${analytics.kpis.totalUnits.toLocaleString()} units)`,
        `Date span: ${analytics.kpis.dateMin || 'N/A'} to ${analytics.kpis.dateMax || 'N/A'}`,
      ],
    ],
    styles: { fontSize: 8, cellPadding: 2.5 },
    headStyles: { fillColor: NAVY, textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: SLATE_BG },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // 2. What the Source Code Actually Performed
  if (sourceAnalysis) {
    sectionHeading(
      '2. Source Code Execution Analysis (What the Code Performed)',
      sourceAnalysis.narrativeSummary.join(' ')
    );
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Stage', 'Operation Performed', 'Code Evidence', 'Location', 'Status']],
      body: sourceAnalysis.operations.map((op) => [
        op.stage,
        op.operation,
        op.evidence,
        op.cellOrLine,
        op.alignmentStatus,
      ]),
      styles: { fontSize: 7.5, cellPadding: 2.2 },
      headStyles: { fillColor: DARK_NAVY, textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: SLATE_BG },
      columnStyles: {
        0: { cellWidth: 26, fontStyle: 'bold' },
        2: { cellWidth: 52, font: 'courier' },
        3: { cellWidth: 16 },
        4: { cellWidth: 24 },
      },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  }

  // 3. Data Cleaning & Transformation Audit
  if (cleaningResult) {
    sectionHeading(
      '3. Data Cleaning & Preprocessing Audit (Raw → Clean)',
      `Raw ${cleaningResult.inspection.rawRows.toLocaleString()} rows reduced to ${cleaningResult.cleanRows.length.toLocaleString()} clean rows (${cleaningResult.rowsRemoved} removed, ${cleaningResult.totalValuesCorrected} values standardised/imputed, 0 remaining blanks).`
    );
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Step', 'Cleaning Operation', 'Rows Affected', 'Analytical Justification']],
      body: cleaningResult.cleaningLog.map((s) => [
        `#${s.stepNumber}`,
        s.step,
        String(s.rowsAffected),
        s.reason,
      ]),
      styles: { fontSize: 8, cellPadding: 2.2 },
      headStyles: { fillColor: NAVY, textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: SLATE_BG },
      columnStyles: {
        0: { cellWidth: 12 },
        2: { cellWidth: 24, halign: 'right' },
      },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  }

  // 4. Executive KPIs & Descriptive Statistics
  sectionHeading(
    '4. Executive Performance KPIs & Descriptive Statistics',
    'Computed directly from the validated active dataset records.'
  );
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Business KPI', 'Value', 'Descriptive Metric', 'Order Revenue', 'Quantity']],
    body: [
      [
        'Total Revenue',
        formatINR(analytics.kpis.totalRevenue),
        'Mean',
        formatINR(analytics.revenueStats.mean),
        analytics.quantityStats.mean.toFixed(2),
      ],
      [
        'Total Orders',
        analytics.kpis.totalOrders.toLocaleString(),
        'Median',
        formatINR(analytics.revenueStats.median),
        analytics.quantityStats.median.toFixed(1),
      ],
      [
        'Total Units Sold',
        analytics.kpis.totalUnits.toLocaleString(),
        'Mode',
        `${formatINR(analytics.revenueStats.mode)} (${analytics.revenueStats.modeCount})`,
        `${analytics.quantityStats.mode} (${analytics.quantityStats.modeCount})`,
      ],
      [
        'Average Order Value',
        formatINR(analytics.kpis.avgOrderValue),
        'Minimum',
        formatINR(analytics.revenueStats.min),
        String(analytics.quantityStats.min),
      ],
      [
        'Avg Selling Price / Distinct Customers',
        `${formatINR(analytics.kpis.avgSellingPrice)} / ${analytics.kpis.uniqueCustomers}`,
        'Maximum',
        formatINR(analytics.revenueStats.max),
        String(analytics.quantityStats.max),
      ],
      [
        'H1 vs. H2 Revenue',
        `${formatINR(analytics.kpis.h1Revenue, 0)} → ${formatINR(analytics.kpis.h2Revenue, 0)}`,
        'Std. Deviation',
        formatINR(analytics.revenueStats.std),
        analytics.quantityStats.std.toFixed(2),
      ],
    ],
    styles: { fontSize: 8, cellPadding: 2.3 },
    headStyles: { fillColor: NAVY, textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: SLATE_BG },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // 5. Embedded Rendered Dashboard Visualizations
  if (chartImages.length > 0) {
    sectionHeading(
      '5. Generated Dashboard Visualizations',
      'Charts rendered directly from the active dataset analysis.'
    );
    const imgWidth = (pageWidth - margin * 2 - 6) / 2;
    const imgHeight = imgWidth * 0.56;
    for (let i = 0; i < chartImages.length; i += 2) {
      ensureSpace(imgHeight + 8);
      const left = chartImages[i];
      doc.addImage(left.dataUrl, 'PNG', margin, y, imgWidth, imgHeight);
      if (chartImages[i + 1]) {
        const right = chartImages[i + 1];
        doc.addImage(right.dataUrl, 'PNG', margin + imgWidth + 6, y, imgWidth, imgHeight);
      }
      y += imgHeight + 6;
    }
  }

  // 6. Category & Top 10 Product Tables
  sectionHeading('6. Category & Top Product Performance Breakdown');
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Category', 'Orders', 'Units', 'Total Revenue', 'Avg Order Value', 'Share %']],
    body: analytics.byCategory.map((c) => [
      c.key,
      String(c.orders),
      String(c.units),
      formatINR(c.revenue),
      formatINR(c.avgOrderValue),
      `${c.revenueSharePct.toFixed(2)}%`,
    ]),
    styles: { fontSize: 8, cellPadding: 2.2 },
    headStyles: { fillColor: NAVY, textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: SLATE_BG },
    columnStyles: {
      1: { halign: 'right' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
    },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Top 10 Product', 'Category', 'Orders', 'Units', 'Avg Selling Price', 'Total Revenue', 'Share %']],
    body: analytics.top10Products.map((p) => [
      p.key,
      p.category,
      String(p.orders),
      String(p.units),
      formatINR(p.avgSellingPrice),
      formatINR(p.revenue),
      `${p.revenueSharePct.toFixed(2)}%`,
    ]),
    styles: { fontSize: 8, cellPadding: 2.2 },
    headStyles: { fillColor: DARK_NAVY, textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: SLATE_BG },
    columnStyles: {
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
      6: { halign: 'right' },
    },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // 7. Region & Payment Summary
  sectionHeading('7. Regional & Payment Channel Breakdown');
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Dimension / Segment', 'Orders', 'Units', 'Revenue', 'Avg Order Value', 'Share %']],
    body: [
      ...analytics.byRegion.map((r) => [
        `Region: ${r.key}`,
        String(r.orders),
        String(r.units),
        formatINR(r.revenue),
        formatINR(r.avgOrderValue),
        `${r.revenueSharePct.toFixed(2)}%`,
      ]),
      ...analytics.byPayment.map((p) => [
        `Payment: ${p.key}`,
        String(p.orders),
        String(p.units),
        formatINR(p.revenue),
        formatINR(p.avgOrderValue),
        `${p.revenueSharePct.toFixed(2)}%`,
      ]),
    ],
    styles: { fontSize: 8, cellPadding: 2.2 },
    headStyles: { fillColor: NAVY, textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: SLATE_BG },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // 8. Validation Check Summary
  if (validationRows.length > 0) {
    sectionHeading(
      '8. Cross-Source Data Validation Summary',
      `${validationRows.filter((r) => r.status === 'MATCH').length} of ${validationRows.length} checks matched across Live App, Clean CSV, Raw→Clean Pipeline, and Reference.`
    );
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Check Metric', 'Live App', 'Clean CSV', 'Pipeline', 'Status']],
      body: validationRows.slice(0, 12).map((r) => [
        r.metric,
        String(r.appValue),
        String(r.cleanCsvValue),
        String(r.pipelineValue),
        r.status,
      ]),
      styles: { fontSize: 7.5, cellPadding: 2 },
      headStyles: { fillColor: DARK_NAVY, textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: SLATE_BG },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  }

  // 9. Automated Analytical Findings & Business Recommendations
  sectionHeading('9. Analytical Findings & Strategic Recommendations');
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Type / Area', 'Summary & Evidence']],
    body: [
      ...insights.findings.map((f) => [`Finding: ${f.title}`, `${f.observation} ${f.evidence}`]),
      ...insights.recommendations.map((rec) => [
        `Action: ${rec.area}`,
        `${rec.action} (${rec.rationale})`,
      ]),
    ],
    styles: { fontSize: 8, cellPadding: 2.5 },
    headStyles: { fillColor: AMBER, textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: SLATE_BG },
    columnStyles: {
      0: { cellWidth: 46, fontStyle: 'bold' },
    },
  });

  // Page numbers footer
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(120, 130, 145);
    doc.text(
      `E-Commerce Sales Performance Analytics Dashboard  |  Page ${p} of ${totalPages}`,
      margin,
      pageHeight - 8
    );
  }

  const arrBuf = doc.output('arraybuffer');
  return new Uint8Array(arrBuf);
}
