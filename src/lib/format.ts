export const rupees = (n: number | string) => {
  const v = Number(n) || 0;
  return (v < 0 ? '-' : '') + '₹' + Math.abs(v).toLocaleString('en-IN', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });
};
const iso = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
export const today = () => iso(new Date());
export function addDays(day: string, n: number) {
  const d = new Date(day + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
/** 2026-12-15 or a timestamp becomes 15-12-2026, as on the old slips. */
export const dmy = (s?: string | null) => {
  if (!s) return '';
  return (s.length > 10 ? iso(new Date(s)) : s).split('-').reverse().join('-');
};
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
/** Keeps search text from breaking the database filter. */
export const safeSearch = (s: string) => s.replace(/[,()%*\\":]/g, ' ').trim();
export function uuid() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
/** 123456 becomes "Rupees One Lakh Twenty Three Thousand Four Hundred Fifty Six Only". Bill totals are whole rupees. */
export function amountInWords(amount: number): string {
  const say = (n: number): string => n < 20 ? ONES[n] : n < 100 ? `${TENS[Math.floor(n / 10)]} ${ONES[n % 10]}` :
    n < 1000 ? `${ONES[Math.floor(n / 100)]} Hundred ${say(n % 100)}` : n < 1e5 ? `${say(Math.floor(n / 1000))} Thousand ${say(n % 1000)}` :
    n < 1e7 ? `${say(Math.floor(n / 1e5))} Lakh ${say(n % 1e5)}` : `${say(Math.floor(n / 1e7))} Crore ${say(n % 1e7)}`;
  const n = Math.round(amount);
  return `Rupees ${n > 0 ? say(n).replace(/\s+/g, ' ').trim() : 'Zero'} Only`;
}
