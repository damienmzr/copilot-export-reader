// Writes a real Excel workbook, without any library: one table per sheet, with filters, frozen headers, dates and numbers that Excel can compute.
// sheets: [{ name, title, notes: [text], columns: [{ title, type, width, get, bar }], rows }]. type: text, integer, number, percent or date,
// or a function of the row. bar: a length behind each number, to compare lines at a glance.
const escapeXml = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]|[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', OFFICE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', PACKAGE = 'http://schemas.openxmlformats.org/package/2006';
const CELL_LIMIT = 32767, STYLE = { text: 0, integer: 1, number: 2, percent: 3, date: 4, header: 5, title: 6, note: 7, headerRight: 8 };
export const columnLetter = i => (i >= 26 ? columnLetter(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + i % 26);
export const excelDay = iso => Math.round(Date.UTC(+iso.slice(0, 4), iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 864e5) + 25569;
const argb = hex => 'FF' + hex.slice(1).toUpperCase();

// Excel refuses some characters in the name of a sheet, more than 31 of them, and two sheets with the same name.
function sheetNames(sheets) {
  const used = new Set();
  return sheets.map(({ name }) => { const clean = name.replace(/[\[\]:*?\/\\]/g, ' ').replace(/^'+|'+$/g, '').trim().slice(0, 31) || 'Sheet'; let one = clean, n = 2; while (used.has(one.toLowerCase())) one = `${clean.slice(0, 28)} ${n++}`; used.add(one.toLowerCase()); return one; });
}

function styles({ header, onHeader }) {
  const font = (size, color, bold) => `<font>${bold ? '<b/>' : ''}<sz val="${size}"/><color rgb="${color}"/><name val="Calibri"/><family val="2"/></font>`;
  const cell = (number, more = '', inside = '') => `<xf numFmtId="${number}" fontId="0" fillId="0" borderId="0" xfId="0"${number ? ' applyNumberFormat="1"' : ''}${more}>${inside}</xf>`;
  return `${XML}<styleSheet xmlns="${MAIN}"><fonts count="4">${font(11, 'FF0B0F0D')}${font(11, argb(onHeader), true)}${font(18, 'FF0B0F0D', true)}${font(10, 'FF5C6764')}</fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="${argb(header)}"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="9">${cell(0)}${cell(3)}${cell(4)}${cell(9)}${cell(14)}${[5, 6, 7, 8].map(i => `<xf numFmtId="0" fontId="${{ 5: 1, 6: 2, 7: 3, 8: 1 }[i]}" fillId="${i === 5 || i === 8 ? 2 : 0}" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment ${i === 8 ? 'horizontal="right" ' : ''}vertical="center"/></xf>`).join('')}</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles><dxfs count="0"/><tableStyles count="0" defaultTableStyle="TableStyleMedium2" defaultPivotStyle="PivotStyleLight16"/></styleSheet>`;
}

// One sheet and its table. A text always stays a text: a name that starts with = never becomes a formula.
function sheetXml({ title, notes = [], columns, rows }, index, text, bars) {
  const top = notes.length + 3, titles = new Set(), last = columnLetter(columns.length - 1), widths = columns.map(c => c.title.length + 5);
  const heads = columns.map(c => { let name = c.title, n = 2; while (titles.has(name.toLowerCase())) name = `${c.title} ${n++}`; titles.add(name.toLowerCase()); return name; });
  const words = (at, v, style) => `<c r="${at}" s="${style}" t="s"><v>${text(v)}</v></c>`, right = c => typeof c.type === 'string' && c.type !== 'text';
  const cell = (c, i, row, r) => {
    const v = c.get(row), at = `${columnLetter(i)}${r}`, type = typeof c.type === 'function' ? c.type(row) : c.type || 'text'; if (v == null || v === '') return '';
    if (type === 'date' && /^\d{4}-\d{2}-\d{2}/.test(v)) { widths[i] = Math.max(widths[i], 12); return `<c r="${at}" s="${STYLE.date}"><v>${excelDay(v)}</v></c>`; }
    if (typeof v === 'number' && type !== 'text') return Number.isFinite(v) ? `<c r="${at}" s="${STYLE[type]}"><v>${v}</v></c>` : '';
    widths[i] = Math.max(widths[i], String(v).length + 2); return words(at, v, STYLE.text);
  };
  const body = rows.map((row, k) => `<row r="${top + 1 + k}">${columns.map((c, i) => cell(c, i, row, top + 1 + k)).join('')}</row>`).join(''), end = top + Math.max(1, rows.length);
  const bar = columns.flatMap((c, i) => c.bar && rows.length > 1 ? [`<conditionalFormatting sqref="${columnLetter(i)}${top + 1}:${columnLetter(i)}${end}"><cfRule type="dataBar" priority="${i + 1}"><dataBar><cfvo type="num" val="0"/><cfvo type="max"/><color rgb="${argb(c.bar === true ? bars : c.bar)}"/></dataBar></cfRule></conditionalFormatting>`] : []).join('');
  const wide = columns.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.width || Math.min(48, widths[i])}" customWidth="1"/>`).join('');
  return {
    sheet: `${XML}<worksheet xmlns="${MAIN}" xmlns:r="${OFFICE}"><sheetViews><sheetView showGridLines="0" workbookViewId="0"${index ? '' : ' tabSelected="1"'}><pane ySplit="${top}" topLeftCell="A${top + 1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${top + 1}" sqref="A${top + 1}"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${wide}</cols><sheetData>`
      + `<row r="1" ht="30" customHeight="1">${words('A1', title, STYLE.title)}</row>${notes.map((n, i) => `<row r="${i + 2}">${words(`A${i + 2}`, n, STYLE.note)}</row>`).join('')}<row r="${top}" ht="24" customHeight="1">${heads.map((name, i) => words(`${columnLetter(i)}${top}`, name, right(columns[i]) ? STYLE.headerRight : STYLE.header)).join('')}</row>${body}</sheetData>${bar}`
      + `<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape"/><tableParts count="1"><tablePart r:id="rId1"/></tableParts></worksheet>`,
    table: `${XML}<table xmlns="${MAIN}" id="${index + 1}" name="Table${index + 1}" displayName="Table${index + 1}" ref="A${top}:${last}${end}" totalsRowShown="0"><autoFilter ref="A${top}:${last}${end}"/><tableColumns count="${columns.length}">${heads.map((name, i) => `<tableColumn id="${i + 1}" name="${escapeXml(name)}"/>`).join('')}</tableColumns><tableStyleInfo name="TableStyleLight1" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/></table>`
  };
}

export async function writeXlsx(sheets, { header = '#0b0f0d', onHeader = '#ffffff', bars = '#2faf88', title = '' } = {}) {
  const words = new Map(), text = v => { const s = String(v).slice(0, CELL_LIMIT); if (!words.has(s)) words.set(s, words.size); return words.get(s); };
  const names = sheetNames(sheets), parts = sheets.map((s, i) => sheetXml(s, i, text, bars)), type = (part, name) => `<Override PartName="/${part}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.${name}+xml"/>`;
  const relations = list => `${XML}<Relationships xmlns="${PACKAGE}/relationships">${list.map(([name, target], i) => `<Relationship Id="rId${i + 1}" Type="${name.includes('/') ? name : `${OFFICE}/${name}`}" Target="${target}"/>`).join('')}</Relationships>`;
  const files = {
    '[Content_Types].xml': `${XML}<Types xmlns="${PACKAGE}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${type('xl/workbook.xml', 'sheet.main')}${type('xl/styles.xml', 'styles')}${type('xl/sharedStrings.xml', 'sharedStrings')}${parts.map((_, i) => type(`xl/worksheets/sheet${i + 1}.xml`, 'worksheet') + type(`xl/tables/table${i + 1}.xml`, 'table')).join('')}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`,
    '_rels/.rels': relations([['officeDocument', 'xl/workbook.xml'], [`${PACKAGE}/relationships/metadata/core-properties`, 'docProps/core.xml']]),
    'docProps/core.xml': `${XML}<cp:coreProperties xmlns:cp="${PACKAGE}/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${escapeXml(title)}</dc:title><dc:creator>Copilot Export Reader</dc:creator></cp:coreProperties>`,
    'xl/workbook.xml': `${XML}<workbook xmlns="${MAIN}" xmlns:r="${OFFICE}"><bookViews><workbookView xWindow="0" yWindow="0" windowWidth="28800" windowHeight="15000" tabRatio="850"/></bookViews><sheets>${names.map((n, i) => `<sheet name="${escapeXml(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': relations([...parts.map((_, i) => ['worksheet', `worksheets/sheet${i + 1}.xml`]), ['styles', 'styles.xml'], ['sharedStrings', 'sharedStrings.xml']]),
    'xl/styles.xml': styles({ header, onHeader })
  };
  parts.forEach((p, i) => { files[`xl/worksheets/sheet${i + 1}.xml`] = p.sheet; files[`xl/worksheets/_rels/sheet${i + 1}.xml.rels`] = relations([['table', `../tables/table${i + 1}.xml`]]); files[`xl/tables/table${i + 1}.xml`] = p.table; });
  files['xl/sharedStrings.xml'] = `${XML}<sst xmlns="${MAIN}" uniqueCount="${words.size}">${[...words.keys()].map(s => `<si><t xml:space="preserve">${escapeXml(s)}</t></si>`).join('')}</sst>`;
  return zip(files);
}

// ---------- the ZIP around the files, compressed by the browser itself
const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc32 = bytes => { let c = 0xffffffff; for (const b of bytes) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const deflate = async bytes => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());

async function zip(files) {
  const encoder = new TextEncoder(), chunks = [], index = []; let at = 0;
  const numbers = list => { const bytes = new Uint8Array(list.reduce((s, [size]) => s + size, 0)), view = new DataView(bytes.buffer); let p = 0; for (const [size, v] of list) { size === 4 ? view.setUint32(p, v, true) : view.setUint16(p, v, true); p += size; } return bytes; };
  const push = (list, ...bytes) => { for (const b of bytes) list.push(b); return bytes.reduce((s, b) => s + b.length, 0); };
  for (const [name, content] of Object.entries(files)) {
    // Name in UTF-8, date of January 1, 1980: the same data always gives the same file.
    const raw = encoder.encode(content), small = await deflate(raw), path = encoder.encode(name), about = [[2, 20], [2, 0x800], [2, 8], [2, 0], [2, 33], [4, crc32(raw)], [4, small.length], [4, raw.length], [2, path.length], [2, 0]];
    push(index, numbers([[4, 0x02014b50], [2, 20], ...about, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]]), path);
    at += push(chunks, numbers([[4, 0x04034b50], ...about]), path, small);
  }
  const size = index.reduce((s, b) => s + b.length, 0), n = Object.keys(files).length;
  push(chunks, ...index, numbers([[4, 0x06054b50], [2, 0], [2, 0], [2, n], [2, n], [4, size], [4, at], [2, 0]]));
  const out = new Uint8Array(chunks.reduce((s, b) => s + b.length, 0)); let p = 0; for (const b of chunks) { out.set(b, p); p += b.length; } return out;
}
