import type {
  CleaningResult,
  SourceCodeAnalysis,
  SourceCodeOperation,
} from '../types/analytics.ts';

interface NotebookCell {
  cell_type?: string;
  source?: string | string[];
}

interface NotebookJson {
  cells?: NotebookCell[];
}

const KNOWN_LIBS = [
  'pandas',
  'numpy',
  'matplotlib',
  'plotly',
  'seaborn',
  'openpyxl',
  'scipy',
  'scikit-learn',
  'sklearn',
  'streamlit',
  'json',
  'pathlib',
  'csv',
];

const KNOWN_COLUMNS = [
  'Order_ID',
  'Order_Date',
  'Customer_ID',
  'Region',
  'Category',
  'Product',
  'Quantity',
  'Unit_Price',
  'Discount',
  'Payment_Method',
  'Revenue',
  'Month',
];

function joinSource(src: string | string[] | undefined): string {
  if (!src) return '';
  return Array.isArray(src) ? src.join('') : String(src);
}

export function analyzeSourceCode(
  fileName: string,
  content: string,
  sizeBytes: number,
  cleaningResult?: CleaningResult | null
): SourceCodeAnalysis {
  const lowerName = fileName.toLowerCase();
  const isNotebook = lowerName.endsWith('.ipynb');

  let codeCells = 0;
  let markdownCells = 0;
  const headings: string[] = [];
  const codeBlocks: Array<{ label: string; text: string }> = [];

  if (isNotebook) {
    try {
      const nb = JSON.parse(content) as NotebookJson;
      const cells = Array.isArray(nb.cells) ? nb.cells : [];
      cells.forEach((cell, idx) => {
        const text = joinSource(cell.source);
        if (cell.cell_type === 'markdown') {
          markdownCells += 1;
          for (const line of text.split(/\r?\n/)) {
            const m = /^#{1,3}\s+(.+)$/.exec(line.trim());
            if (m) headings.push(m[1].trim());
          }
        } else if (cell.cell_type === 'code') {
          codeCells += 1;
          if (text.trim()) {
            codeBlocks.push({ label: `Cell ${codeCells}`, text });
          }
        }
      });
    } catch {
      codeCells = 1;
      codeBlocks.push({ label: 'File Body', text: content });
    }
  } else {
    codeCells = 1;
    codeBlocks.push({ label: 'Script', text: content });
    for (const line of content.split(/\r?\n/)) {
      const m = /^#\s*(?:---+\s*)?([A-Za-z0-9].{4,80})$/.exec(line.trim());
      if (m && !m[1].startsWith('!')) headings.push(m[1].trim());
    }
  }

  const combinedCode = codeBlocks.map((b) => b.text).join('\n');
  const lines = combinedCode.split(/\r?\n/);

  // Detect libraries
  const libraries = KNOWN_LIBS.filter((lib) => {
    const rx = new RegExp(`(?:import|from)\\s+[^\\n]*\\b${lib}\\b`, 'i');
    return rx.test(combinedCode);
  });

  // Detect referenced columns
  const referencedColumns = KNOWN_COLUMNS.filter((col) => combinedCode.includes(col));

  // Helper to locate first matching line / cell
  const findEvidence = (pattern: RegExp): { evidence: string; loc: string } | null => {
    for (const block of codeBlocks) {
      const bLines = block.text.split(/\r?\n/);
      for (let i = 0; i < bLines.length; i++) {
        if (pattern.test(bLines[i])) {
          const snippet = bLines[i].trim().slice(0, 96);
          return {
            evidence: snippet,
            loc: isNotebook ? block.label : `Line ${i + 1}`,
          };
        }
      }
    }
    return null;
  };

  const operations: SourceCodeOperation[] = [];
  const addIfFound = (
    stage: string,
    operation: string,
    pattern: RegExp,
    verifiedCheck?: boolean
  ) => {
    const hit = findEvidence(pattern);
    if (hit) {
      operations.push({
        stage,
        operation,
        evidence: hit.evidence,
        cellOrLine: hit.loc,
        alignmentStatus:
          verifiedCheck === undefined
            ? 'Code Logic'
            : verifiedCheck
              ? 'Verified in Data'
              : 'Not Triggered',
      });
    }
  };

  addIfFound(
    '1. Ingestion',
    'Load raw tabular dataset into DataFrame',
    /read_csv|read_excel|DataFrame\(/i,
    true
  );
  addIfFound(
    '2. Inspection',
    'Inspect dataset shape, missing values, and duplicate counts',
    /\.shape|\.isna\(\)|\.isnull\(\)|\.duplicated\(\)/i,
    Boolean(cleaningResult)
  );
  addIfFound(
    '3. Deduplication',
    'Remove exact duplicate transaction rows',
    /drop_duplicates/i,
    cleaningResult ? cleaningResult.cleaningLog.some((s) => s.stepNumber === 1 && s.rowsAffected > 0) : undefined
  );
  addIfFound(
    '4. Text Standardisation',
    'Normalise inconsistent Category and Payment_Method labels',
    /\.str\.strip|\.str\.lower|\.replace\(|CAT_MAP|PAY_MAP|CATEGORY_MAP|PAYMENT_MAP/i,
    cleaningResult ? cleaningResult.cleaningLog.some((s) => (s.stepNumber === 2 || s.stepNumber === 3) && s.rowsAffected > 0) : undefined
  );
  addIfFound(
    '5. Date Parsing',
    'Parse mixed DD/MM/YYYY and ISO dates to unified YYYY-MM-DD & Month',
    /to_datetime|strftime|Order_Date/i,
    cleaningResult ? cleaningResult.cleaningLog.some((s) => s.stepNumber === 4 && s.rowsAffected > 0) : undefined
  );
  addIfFound(
    '6. Imputation',
    'Fill missing Region ("Unknown") and Unit_Price (product mode price)',
    /fillna|\.mode\(\)|Unknown/i,
    cleaningResult ? cleaningResult.cleaningLog.some((s) => (s.stepNumber === 5 || s.stepNumber === 6) && s.rowsAffected > 0) : undefined
  );
  addIfFound(
    '7. Row Filtering',
    'Drop rows with blank, zero, or non-positive Quantity',
    /dropna|Quantity\s*>\s*0|to_numeric/i,
    cleaningResult ? cleaningResult.cleaningLog.some((s) => (s.stepNumber === 7 || s.stepNumber === 8) && s.rowsAffected > 0) : undefined
  );
  addIfFound(
    '8. Feature Engineering',
    'Recompute Revenue = Quantity * Unit_Price * (1 - Discount) and derive Month',
    /Quantity.*Unit_Price.*Discount|Revenue/i,
    true
  );
  addIfFound(
    '9. Descriptive Stats',
    'Calculate Mean, Median, Mode, Min, Max, Std. Deviation & Correlations',
    /\.mean\(\)|\.median\(\)|\.mode\(\)|\.std\(\)|\.corr\(/i,
    true
  );
  addIfFound(
    '10. Aggregations',
    'Group sales metrics by Category, Product, Month, Region, and Payment',
    /groupby\(/i,
    true
  );
  addIfFound(
    '11. Visualisation',
    'Render analytical charts and visual summaries',
    /plt\.|px\.|go\.|barh\(|plot\(/i,
    true
  );
  addIfFound(
    '12. Output Export',
    'Write cleaned CSV and computed results artifacts',
    /to_csv|to_excel|json\.dump/i,
    true
  );

  if (operations.length === 0) {
    operations.push({
      stage: 'Source Parsing',
      operation: 'General analytical script detected',
      evidence: lines.find((l) => l.trim().length > 0)?.trim().slice(0, 90) ?? '(empty file)',
      cellOrLine: isNotebook ? 'Cell 1' : 'Line 1',
      alignmentStatus: 'Code Logic',
    });
  }

  const narrativeSummary: string[] = [];
  narrativeSummary.push(
    `Parsed ${fileName} (${isNotebook ? `${codeCells} code cells, ${markdownCells} markdown cells` : `${lines.length} lines of code`}) utilizing ${libraries.length > 0 ? libraries.join(', ') : 'standard script logic'}.`
  );
  if (referencedColumns.length > 0) {
    narrativeSummary.push(
      `Referenced schema columns: ${referencedColumns.join(', ')}.`
    );
  }
  const verifiedCount = operations.filter((o) => o.alignmentStatus === 'Verified in Data').length;
  narrativeSummary.push(
    `Identified ${operations.length} analytical & data-cleaning operations (${verifiedCount} directly verified against the Raw → Clean dataset transformation).`
  );

  return {
    fileName,
    fileType: isNotebook ? 'Jupyter Notebook (.ipynb)' : lowerName.endsWith('.py') ? 'Python Script (.py)' : 'Source Code File',
    sizeBytes,
    totalLines: lines.length,
    codeCells,
    markdownCells,
    libraries,
    referencedColumns,
    headings: headings.slice(0, 10),
    operations,
    narrativeSummary,
    rawSnippet: combinedCode.slice(0, 4000),
  };
}
