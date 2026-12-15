'use client';
import { t, useLang } from '@/lib/lang';
import { useEffect, useState } from 'react';
import { errorText, supabase } from '@/lib/supabase';
import { addDays, dmy, rupees, today } from '@/lib/format';
import { gname } from '@/lib/garments';
import { useShop } from '@/components/shop';
import { Field, Loading, OrderRow, Problem, itemsText } from '@/components/ui';
import type { Order } from '@/lib/types';

type Report = { booked: { count: number; value: number }; delivered: number; collected: number; pending: number; methods: Record<string, number>;
  days: { day: string; orders: number; delivered: number; collected: number }[]; garments: { garment: string; pieces: number; value: number }[] };
const cell = (v: string | number) => { const s = String(v ?? ''); return `"${(typeof v === 'string' && /^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
export default function Reports() {
  useLang();
  const { owner, toast } = useShop(); const day = today();
  const [range, setRange] = useState({ from: day.slice(0, 8) + '01', to: day }); const [r, setR] = useState<Report | null>(null); const [due, setDue] = useState<Order[]>([]);
  const [err, setErr] = useState(''); const [tries, setTries] = useState(0); const [busy, setBusy] = useState(false);
  const bad = !range.from || !range.to || range.from > range.to || addDays(range.from, 366) < range.to;
  useEffect(() => {
    if (!owner || bad) return; let live = true;
    Promise.all([supabase.rpc('owner_report', { p_from: range.from, p_to: range.to }), supabase.from('orders_view').select('*').is('cancelled_at', null).gt('balance', 0).order('balance', { ascending: false }).limit(20)]).then(([a, b]) => {
      if (!live) return; const e = a.error || b.error;
      if (e) setErr(errorText(e)); else { setErr(''); setR(a.data as Report); setDue(b.data as Order[]); }
    });
    return () => { live = false; };
  }, [range, owner, bad, tries]);
  if (!owner) return <Problem text="Only the owner can see reports." />;
  async function download() {
    setBusy(true); const all: Order[] = [];
    for (let at = 0; ; at += 500) {
      const { data, error } = await supabase.from('orders_view').select('*').gte('order_date', range.from).lte('order_date', range.to).order('bill_no').range(at, at + 499);
      if (error) { toast(errorText(error), true); setBusy(false); return; }
      all.push(...(data as Order[])); if (data.length < 500) break;
    }
    const lines = [['Bill no', 'Order date', 'Customer', 'Mobile', 'Items', 'Amount', 'Discount', 'GST', 'Total', 'Paid', 'Balance', 'Delivery date', 'Delivered on', 'Cancelled'],
      ...all.map((o) => [o.bill_no, dmy(o.order_date), o.customer_name, o.customer_phone, itemsText(o.items), o.subtotal, o.discount, o.gst_amount, o.total, o.paid, o.balance, dmy(o.delivery_date), dmy(o.delivered_on), o.cancelled_at ? 'Yes' : ''])];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + lines.map((l) => l.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }));
    a.download = `orders ${range.from} to ${range.to}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); setBusy(false);
  }
  const presets: [string, string, string][] = [['Today', day, day], ['Yesterday', addDays(day, -1), addDays(day, -1)], ['Last 7 days', addDays(day, -6), day], ['This month', day.slice(0, 8) + '01', day], ['Last month', addDays(day.slice(0, 8) + '01', -1).slice(0, 8) + '01', addDays(day.slice(0, 8) + '01', -1)]];
  const days = r?.days.filter((d) => d.orders || d.delivered || d.collected) ?? []; const top = Math.max(1, ...days.map((d) => d.collected));
  return (
    <>
      <header className="head"><h1>{t('Reports')}</h1><button className="btn" onClick={download} disabled={busy || bad}>{t(busy ? 'Preparing…' : 'Download for Excel')}</button></header>
      <div className="chips">{presets.map(([l, a, b]) => <button key={l} className={'btn small' + (range.from === a && range.to === b ? ' main' : '')} onClick={() => setRange({ from: a, to: b })}>{t(l)}</button>)}</div>
      <div className="range"><Field label="From"><input type="date" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} /></Field><Field label="To"><input type="date" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} /></Field></div>
      {bad ? <p className="err">{t('Choose a From date before the To date, within one year.')}</p> : err ? <Problem text={err} retry={() => setTries(tries + 1)} /> : !r ? <Loading /> : <>
        <div className="stats"><div><b>{rupees(r.collected)}</b><span>{t('Money received')}</span><small>{['cash', 'upi', 'card'].filter((m) => r.methods[m]).map((m) => `${t({ cash: 'Cash', upi: 'UPI', card: 'Card' }[m]!)} ${rupees(r.methods[m])}`).join(', ') || t('None')}</small></div>
          <div><b>{r.booked.count}</b><span>{t('Orders taken')}</span><small>{t('worth {x}', { x: rupees(r.booked.value) })}</small></div><div><b>{r.delivered}</b><span>{t('Orders delivered')}</span></div><div className={r.pending > 0 ? 'bad' : ''}><b>{rupees(r.pending)}</b><span>{t('Balance to collect')}</span><small>{t('all orders till today')}</small></div></div>
        <div className="two">
          <section className="card"><h2>{t('Day by day')}</h2>{days.length ? <table className="table"><thead><tr><th>{t('Date')}</th><th>{t('Orders')}</th><th>{t('Delivered')}</th><th>{t('Received')}</th></tr></thead><tbody>{[...days].reverse().map((d) => <tr key={d.day}><td>{dmy(d.day)}</td><td>{d.orders}</td><td>{d.delivered}</td><td className="bar"><i style={{ width: `${Math.max(0, d.collected) / top * 100}%` }} /><b>{rupees(d.collected)}</b></td></tr>)}</tbody></table> : <p className="muted">{t('No orders or payments in these dates.')}</p>}</section>
          <section className="card"><h2>{t('Garments ordered')}</h2>{r.garments.length ? <table className="table"><thead><tr><th>{t('Garment')}</th><th>{t('Pieces')}</th><th>{t('Value')}</th></tr></thead><tbody>{r.garments.map((g) => <tr key={g.garment}><td>{gname(g.garment)}</td><td>{g.pieces}</td><td><b>{rupees(g.value)}</b></td></tr>)}</tbody></table> : <p className="muted">{t('No orders in these dates.')}</p>}</section>
        </div>
        {due.length > 0 && <section><h2>{t('Biggest balances')}</h2><div className="rows">{due.map((o) => <OrderRow key={o.id} o={o} />)}</div></section>}</>}
    </>
  );
}
