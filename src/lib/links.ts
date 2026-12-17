import type { Settings } from './types';

export const validUpi = (id: string) => /^[A-Za-z0-9._-]{2,}@[A-Za-z][A-Za-z0-9]+$/.test(id);
export function upiUrl(s: Pick<Settings, 'upi_id' | 'name'>, bill: number, amount: number): string {
  if (!validUpi(s.upi_id) || !(amount > 0)) return '';
  return `upi://pay?pa=${s.upi_id}&pn=${encodeURIComponent(s.name)}&am=${Number(amount).toFixed(2)}&cu=INR&tn=${encodeURIComponent(`Bill ${bill}`)}`;
}
