import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import ExcelJS from 'exceljs';
import { createServer as createViteServer } from 'vite';
import { buildCompleteExcelWorkbook, buildSummaryExcelWorkbook } from './src/lib/excelExport.ts';
import type { CleaningStepLog, CleanSalesRecord, RawSalesRecord } from './src/types/analytics.ts';

const PORT = 3000;
const ROOT_DIR = process.cwd();
const ASSETS_DIR = path.join(ROOT_DIR, 'public', 'assets', 'aistudio');

function classifyAsset(filename: string): 'raw_csv' | 'clean_csv' | 'excel' | 'notebook' | 'report_pdf' | 'image' | 'other' {
  const lower = filename.toLowerCase();
  if (lower.includes('raw') && lower.endsWith('.csv')) return 'raw_csv';
  if (lower.includes('clean') && lower.endsWith('.csv')) return 'clean_csv';
  if (lower.endsWith('.csv') || lower.endsWith('.xlsx') || lower.endsWith('.xls')) return 'excel';
  if (lower.endsWith('.ipynb')) return 'notebook';
  if (lower.endsWith('.pdf')) return 'report_pdf';
  if (lower.endsWith('.png') || lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image';
  return 'other';
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '30mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', port: PORT });
  });

  app.get('/api/datasets/default', (_req, res) => {
    try {
      const rawCsv = fs.readFileSync(path.join(ASSETS_DIR, 'ecommerce_sales_raw_d64524cb.csv'), 'utf-8');
      const cleanCsv = fs.readFileSync(path.join(ASSETS_DIR, 'ecommerce_sales_clean_4fd5cb0f.csv'), 'utf-8');
      const notebookText = fs.readFileSync(
        path.join(ASSETS_DIR, 'Ecommerce_Sales_Analysis_6ac27bc0.ipynb'),
        'utf-8'
      );
      const resultsJson = JSON.parse(fs.readFileSync(path.join(ASSETS_DIR, 'results_35a5e81b.json'), 'utf-8'));

      const files = fs.readdirSync(ASSETS_DIR).map((name) => {
        const stat = fs.statSync(path.join(ASSETS_DIR, name));
        const category = classifyAsset(name);
        return {
          name,
          sizeBytes: stat.size,
          category,
          url: `/assets/aistudio/${name}`,
        };
      });

      res.json({
        rawCsv,
        cleanCsv,
        notebookText,
        notebookName: 'Ecommerce_Sales_Analysis_6ac27bc0.ipynb',
        resultsJson,
        files,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load default datasets.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/export/excel', async (req, res) => {
    try {
      const body = req.body as {
        mode?: 'complete' | 'summary';
        rawRows?: RawSalesRecord[];
        cleanRows?: CleanSalesRecord[];
        cleaningLog?: CleaningStepLog[];
      };
      const cleanRows = body.cleanRows ?? [];
      const rawRows = body.rawRows ?? [];
      const cleaningLog = body.cleaningLog ?? [];
      if (!Array.isArray(cleanRows) || cleanRows.length === 0) {
        res.status(400).json({ error: 'No clean records available to export.' });
        return;
      }

      if (body.mode === 'summary') {
        const { computeAnalytics } = await import('./src/lib/analyticsEngine.ts');
        const analytics = computeAnalytics(cleanRows);
        const bytes = await buildSummaryExcelWorkbook({ analytics, cleaningLog });
        res.setHeader(
          'Content-Type',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        );
        res.setHeader('Content-Disposition', 'attachment; filename="ecommerce_sales_summary.xlsx"');
        res.send(Buffer.from(bytes));
        return;
      }

      const bytes = await buildCompleteExcelWorkbook({ rawRows, cleanRows, cleaningLog });
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader('Content-Disposition', 'attachment; filename="sales_analysis_complete.xlsx"');
      res.send(Buffer.from(bytes));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Excel export failed.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/upload/parse-xlsx', async (req, res) => {
    try {
      const { base64, filename } = req.body as { base64?: string; filename?: string };
      if (!base64) {
        res.status(400).json({ error: 'Missing base64 file content.' });
        return;
      }
      const buffer = Buffer.from(base64, 'base64');
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(buffer as unknown as ArrayBuffer);

      const sheetNames = workbook.worksheets.map((ws) => ws.name);
      const preferred =
        workbook.getWorksheet('Clean_Data') ??
        workbook.getWorksheet('Raw_Data') ??
        workbook.worksheets[0];

      if (!preferred) {
        res.status(400).json({ error: 'Workbook contains no worksheets.' });
        return;
      }

      const rows: Array<Record<string, string>> = [];
      let headers: string[] = [];
      preferred.eachRow((row, rowNumber) => {
        const values = row.values as Array<unknown>;
        const cells = values.slice(1).map((v) => {
          if (v && typeof v === 'object' && 'result' in v) return String((v as { result: unknown }).result ?? '');
          if (v instanceof Date) return v.toISOString().slice(0, 10);
          return String(v ?? '').trim();
        });
        if (rowNumber === 1) {
          headers = cells;
        } else if (cells.some((c) => c !== '')) {
          const obj: Record<string, string> = {};
          headers.forEach((h, i) => {
            if (h) obj[h] = cells[i] ?? '';
          });
          rows.push(obj);
        }
      });

      res.json({
        filename: filename ?? 'uploaded.xlsx',
        activeSheet: preferred.name,
        sheetNames,
        headers,
        rows,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to parse Excel workbook.';
      res.status(400).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer();
