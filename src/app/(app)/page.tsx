'use client';
import { useShop } from '@/components/shop';
import { Master } from '@/components/art';
import { L, t, useLang } from '@/lib/lang';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { errorText, supabase } from '@/lib/supabase';
import { addDays, dmy, rupees, today } from '@/lib/format';
import { Loading, OrderRow, Problem } from '@/components/ui';
import type { Order } from '@/lib/types';

const daysSince = (at: string | null) => at ? Math.floor((Date.now() - Date.parse(at)) / 86400000) : 999;
export default function Home() {
  useLang(); const { settings } = useShop();
  const [orders, setOrders] = useState<Order[] | null>(null); const [err, setErr] = useState('');
  const load = useCallback(async () => {
    setErr('');
    const { data, error } = await supabase.from('orders_view').select('*').is('delivered_on', null).is('cancelled_at', null).order('delivery_date').order('bill_no').limit(1000);
    if (error) setErr(errorText(error)); else setOrders(data as Order[]);
  }, []);
  useEffect(() => { load(); }, [load]);
  if (err) return <Problem text={err} retry={load} />;
  if (!orders) return <Loading />;
  const day = today(); const week = addDays(day, 7);
  const late = orders.filter((o) => o.delivery_date < day), due = orders.filter((o) => o.delivery_date === day);
  const trials = orders.filter((o) => o.trial_date === day && !o.all_ready), ready = orders.filter((o) => o.all_ready);
  const coming = orders.filter((o) => o.delivery_date > day && o.delivery_date <= week);
  const stats = [
    { n: due.length, en: 'Due today', mr: 'आज द्यायचे', tab: 'today' }, { n: late.length, en: 'Late', mr: 'उशीर झालेले', tab: 'late', bad: late.length > 0 },
    { n: ready.length, en: 'Ready to give', mr: 'तयार', tab: 'ready' }, { n: orders.length, en: 'All open orders', mr: 'चालू ऑर्डर', tab: 'open' }];
  const list = (title: string, rows: Order[]) => rows.length > 0 && <section><h2>{t(title)}</h2><div className="rows">{rows.map((o) => <OrderRow key={o.id} o={o} />)}</div></section>;
  return (
    <>
      <header className="hero"><div><h1>{t('Today')}</h1><p>{dmy(day)}</p><p className="hero-line">{t('Good work starts with a correct measurement.')}</p><Link className="btn gold" href="/orders/new">{t('New order')}</Link></div><Master className="hero-man" /></header>
      {orders.length > 0 && daysSince(settings.last_backup_at) >= 7 && <p className="warn" style={{ marginBottom: 16 }}>{settings.last_backup_at ? t('The last backup was {n} days ago.', { n: daysSince(settings.last_backup_at) }) : t('No backup has been taken yet.')} <Link href="/settings#backup">{t('Take a backup')}</Link></p>}
      <div className="stats">{stats.map((s) => <Link key={s.tab} href={`/orders?tab=${s.tab}`} className={s.bad ? 'bad' : ''}><b>{s.n}</b><span>{L(s)}</span></Link>)}</div>
      {orders.length === 0 && <p className="empty">{t('No open orders. Take the first one with New order.')}</p>}
      {list('Late', late)}{list('Deliver today', due)}{list('Trial today', trials)}{list('Next 7 days', coming)}
      {orders.length > 0 && !late.length && !due.length && !trials.length && !coming.length && <p className="empty">{t('Nothing due in the next 7 days.')}</p>}
      {orders.length > 0 && <p className="muted">{t('Balance on open orders')}: {rupees(orders.reduce((n, o) => n + o.balance, 0))}</p>}
    </>
  );
}
