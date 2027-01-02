export interface ParsedGuestCsvRow {
  sourceId: string;
  name: string;
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (quoted && text[i + 1] === '"') {
        field += '"';
        i++;
      } else {
        quoted = !quoted;
      }
    } else if (ch === ',' && !quoted) {
      row.push(field);
      field = '';
    } else if ((ch === '\n' || ch === '\r') && !quoted) {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (quoted) {
    throw new Error('The guest CSV has an unclosed quoted field.');
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

export function extractGuestsFromCsv(text: string): ParsedGuestCsvRow[] {
  const rows = parseCsv(text).filter((row) => row.some((cell) => cell.trim()));
  if (!rows.length) {
    throw new Error('CSV file is empty.');
  }
  const headers = rows[0].map((v) => v.trim().replace(/^\uFEFF/, '').toLowerCase());
  const idIndex = headers.indexOf('id');
  const nameIndex = headers.indexOf('name');
  if (idIndex < 0 || nameIndex < 0) {
    throw new Error('CSV needs "id" and "name" columns.');
  }

  return rows
    .slice(1)
    .map((row) => ({
      sourceId: (row[idIndex] || '').trim(),
      name: (row[nameIndex] || '').trim(),
    }))
    .filter((row) => row.sourceId && row.name);
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (value: string | number) => {
    const str = String(value ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const lines = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))];
  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
