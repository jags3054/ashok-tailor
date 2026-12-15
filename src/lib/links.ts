import type { Order, Settings } from './types';

/** A QR that points to localhost would be useless on the customer's phone, so there is none until the app is online. */
export function trackUrl(o: Pick<Order, 'track_code'>): string {
  const set = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '');
  const here = typeof window !== 'undefined' && location.protocol === 'https:' ? location.origin : '';
  const base = set || here;
  return base && o.track_code ? `${base}/track/${o.track_code}` : '';
}
export const validUpi = (id: string) => /^[A-Za-z0-9._-]{2,}@[A-Za-z][A-Za-z0-9]+$/.test(id);
export function upiUrl(s: Pick<Settings, 'upi_id' | 'name'>, bill: number, amount: number): string {
  if (!validUpi(s.upi_id) || !(amount > 0)) return '';
  return `upi://pay?pa=${s.upi_id}&pn=${encodeURIComponent(s.name)}&am=${Number(amount).toFixed(2)}&cu=INR&tn=${encodeURIComponent(`Bill ${bill}`)}`;
}
