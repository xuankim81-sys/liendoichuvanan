import * as XLSX from 'xlsx';

export function formatDateTimeNow(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
}

export function exportRowsToExcel(
  rows: Record<string, unknown>[],
  sheetName: string,
  fileName: string
) {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows.length > 0 ? rows : [{ 'Thông báo': 'Chưa có dữ liệu' }]);
  const colWidths =
    rows.length > 0
      ? Object.keys(rows[0]).map((key) => {
          const maxLen = Math.max(
            key.length,
            ...rows.map((r) => String(r[key] ?? '').length)
          );
          return { wch: Math.min(Math.max(maxLen + 3, 12), 48) };
        })
      : [{ wch: 30 }];
  ws['!cols'] = colWidths;
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`);
}

export async function parseExcelFile(file: File): Promise<Record<string, unknown>[]> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const firstSheet = wb.SheetNames[0];
  if (!firstSheet) return [];
  const ws = wb.Sheets[firstSheet];
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' });
}

export function exportHtmlToWord(
  title: string,
  subtitle: string,
  htmlBody: string,
  fileName: string
) {
  const docContent = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:w="urn:schemas-microsoft-com:office:word"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="utf-8" />
      <title>${title}</title>
      <style>
        body { font-family: "Times New Roman", serif; font-size: 13pt; line-height: 1.5; color: #111827; margin: 20px; }
        .doc-header { display: table; width: 100%; margin-bottom: 18px; }
        .doc-header-left, .doc-header-right { display: table-cell; width: 50%; text-align: center; vertical-align: top; }
        h1 { font-size: 15pt; text-transform: uppercase; text-align: center; margin: 12px 0 4px; }
        .subtitle { text-align: center; font-style: italic; margin-bottom: 16px; }
        table { border-collapse: collapse; width: 100%; margin: 12px 0; font-size: 11pt; }
        th, td { border: 1px solid #374151; padding: 6px 8px; text-align: left; vertical-align: top; }
        th { background-color: #F3F4F6; font-weight: bold; text-align: center; }
        .num { text-align: right; }
        .center { text-align: center; }
        .sign-row { display: table; width: 100%; margin-top: 28px; }
        .sign-col { display: table-cell; width: 50%; text-align: center; }
        .muted { color: #4B5563; font-size: 10.5pt; font-style: italic; }
      </style>
    </head>
    <body>
      <div class="doc-header">
        <div class="doc-header-left">
          <div><strong>TRƯỜNG TH & THCS CHU VĂN AN</strong></div>
          <div><strong>LIÊN ĐỘI TNTP HỒ CHÍ MINH</strong></div>
          <div>-----------</div>
        </div>
        <div class="doc-header-right">
          <div><strong>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</strong></div>
          <div><strong>Độc lập - Tự do - Hạnh phúc</strong></div>
          <div>--------------------</div>
        </div>
      </div>
      <h1>${title}</h1>
      <div class="subtitle">${subtitle}</div>
      ${htmlBody}
      <div class="sign-row">
        <div class="sign-col">
          <div><strong>XÁC NHẬN CỦA BAN GIÁM HIỆU</strong></div>
          <div class="muted">(Ký, ghi rõ họ tên)</div>
        </div>
        <div class="sign-col">
          <div><strong>TỔNG PHỤ TRÁCH ĐỘI</strong></div>
          <div class="muted">(Ký, ghi rõ họ tên)</div>
        </div>
      </div>
    </body>
    </html>
  `;
  const blob = new Blob(['\ufeff', docContent], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName.endsWith('.doc') ? fileName : `${fileName}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadJsonFile(data: unknown, fileName: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName.endsWith('.json') ? fileName : `${fileName}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function calcFinalScore(base: number, bonus: number, penalty: number): number {
  return Number(base || 0) + Number(bonus || 0) - Number(penalty || 0);
}
