import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { dmy } from './format';
import { SETS, STYLES, gname } from './garments';
import type { Customer, Karigar, Measured, MeasurementRow, OrderItem, Payment, Values } from './types';

type RawOrder = { id: number; bill_no: number; customer_id: number; order_date: string; trial_date: string | null; delivery_date: string; delivered_on: string | null; cancelled_at: string | null; subtotal: number; discount: number; gst_amount: number; total: number; note: string };
export type Backup = { app: string; taken_at: string; customers: Customer[]; measurements: (MeasurementRow & { customer_id: number })[]; orders: RawOrder[]; order_items: OrderItem[]; payments: (Payment & { order_id: number })[]; karigars: Karigar[] };
type Cell = string | number | null | undefined;

const esc = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** A small Excel writer. Text cells are stored as text, so nothing a customer is called can run as a formula. */
function sheet(rows: Cell[][]) {
  const widths = rows[0].map((_, i) => Math.min(42, Math.max(9, ...rows.slice(0, 300).map((r) => String(r[i] ?? '').length + 2))));
  const body = rows.map((r, n) => `<row>${r.map((c) => typeof c === 'number' ? `<c${n ? '' : ' s="1"'}><v>${c}</v></c>` : `<c t="inlineStr"${n ? '' : ' s="1"'}><is><t xml:space="preserve">${esc(String(c ?? ''))}</t></is></c>`).join('')}</row>`).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${body}</sheetData></worksheet>`;
}
export function workbook(tabs: [string, Cell[][]][]): Uint8Array {
  const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'; const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'; const main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'; const pkg = 'http://schemas.openxmlformats.org/package/2006';
  const type = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
  const files: Record<string, string> = {
    '[Content_Types].xml': `${head}<Types xmlns="${pkg}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${type}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${type}styles+xml"/>${tabs.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${type}worksheet+xml"/>`).join('')}</Types>`,
    '_rels/.rels': `${head}<Relationships xmlns="${pkg}/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `${head}<workbook xmlns="${main}" xmlns:r="${rel}"><sheets>${tabs.map(([n], i) => `<sheet name="${esc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `${head}<Relationships xmlns="${pkg}/relationships">${tabs.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${rel}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${tabs.length + 1}" Type="${rel}/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': `${head}<styleSheet xmlns="${main}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
  };
  tabs.forEach(([, rows], i) => { files[`xl/worksheets/sheet${i + 1}.xml`] = sheet(rows); });
  return zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strToU8(v)])));
}

const sizesText = (set: string, v: Values) => (SETS[set]?.fields ?? []).filter((f) => v[f.key]).map((f) => `${f.en} ${v[f.key]}`).join(', ');
const stylesText = (v: Values) => Object.entries(v ?? {}).map(([k, x]) => `${STYLES[k]?.en ?? k}: ${x}`).join(', ');

export function backupZip(b: Backup): Uint8Array {
  const who = new Map(b.customers.map((c) => [c.id, c])); const bill = new Map(b.orders.map((o) => [o.id, o])); const kar = new Map(b.karigars.map((k) => [k.id, k.name]));
  const paid = new Map<number, number>(); for (const p of b.payments) paid.set(p.order_id, (paid.get(p.order_id) ?? 0) + Number(p.amount));
  const latest = new Set<number>(); const seen = new Set<string>();
  for (const m of [...b.measurements].reverse()) { const k = `${m.customer_id}/${m.set_key}`; if (!seen.has(k)) { seen.add(k); latest.add(m.id); } }
  const fields = [...new Map(Object.values(SETS).flatMap((s) => s.fields).map((f) => [f.key, f.en])).entries()];
  const xlsx = workbook([
    ['Customers', [['No.', 'Name', 'Mobile', 'Address', 'Note', 'Added on'], ...b.customers.map((c) => [c.id, c.name, c.phone, c.address, c.note, dmy(c.created_at)])]],
    ['Measurements', [['Customer no.', 'Name', 'Garment', 'Measured on', 'Latest', ...fields.map(([, en]) => en), 'Styles'], ...b.measurements.map((m) => [m.customer_id, who.get(m.customer_id)?.name, SETS[m.set_key]?.en ?? m.set_key, dmy(m.created_at), latest.has(m.id) ? 'Yes' : '', ...fields.map(([k]) => m.sizes[k]), stylesText(m.styles)])]],
    ['Bills', [['Bill no.', 'Order date', 'Customer', 'Mobile', 'Amount', 'Discount', 'GST', 'Total', 'Paid', 'Balance', 'Trial', 'Delivery', 'Delivered on', 'Cancelled', 'Note'], ...b.orders.map((o) => { const p = paid.get(o.id) ?? 0; const c = who.get(o.customer_id); return [o.bill_no, dmy(o.order_date), c?.name, c?.phone, Number(o.subtotal), Number(o.discount), Number(o.gst_amount), Number(o.total), p, o.cancelled_at ? 0 : Number(o.total) - p, dmy(o.trial_date), dmy(o.delivery_date), dmy(o.delivered_on), o.cancelled_at ? 'Yes' : '', o.note]; })]],
    ['Garments', [['Bill no.', 'Customer', 'Garment', 'Quantity', 'Rate', 'Amount', 'Delivered', 'Karigar', 'Measurements', 'Styles', 'Design no.', 'Description', 'Note'], ...b.order_items.map((i) => { const o = bill.get(i.order_id); return [o?.bill_no, o && who.get(o.customer_id)?.name, gname(i.garment, 'en'), i.quantity, Number(i.rate), Number(i.amount), i.stage === 'delivered' ? 'Yes' : '', i.karigar_id ? kar.get(i.karigar_id) : '', i.measurements.map((m: Measured) => `${SETS[m.set]?.en ?? m.set}: ${sizesText(m.set, m.sizes)}`).join('; '), i.measurements.map((m: Measured) => stylesText(m.styles)).filter(Boolean).join('; '), i.design_no, i.description, i.note]; })]],
    ['Payments', [['Bill no.', 'Date', 'Amount', 'Paid by', 'Type'], ...b.payments.map((p) => [bill.get(p.order_id)?.bill_no, dmy(p.paid_on), Number(p.amount), p.method, p.kind])]],
  ]);
  return zipSync({ 'read in Excel.xlsx': [xlsx, { level: 0 }], 'backup.json': strToU8(JSON.stringify(b)) });
}
/** Accepts the .zip from the button, or the backup.json taken out of it. */
export function readBackup(bytes: Uint8Array): Backup {
  try {
    const json = bytes[0] === 0x50 && bytes[1] === 0x4b ? unzipSync(bytes, { filter: (f) => f.name.endsWith('backup.json') }) : { 'backup.json': bytes };
    const b = JSON.parse(strFromU8(Object.values(json)[0])) as Backup;
    if (b.app === 'ashok-tailor' && Array.isArray(b.customers) && Array.isArray(b.measurements) && Array.isArray(b.orders)) return b;
  } catch { /* falls through to the message below */ }
  throw new Error('This is not a backup file of this app');
}
