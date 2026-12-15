'use client';
import { t, useLang } from '@/lib/lang';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { errorText, supabase } from '@/lib/supabase';
import { safeSearch, today } from '@/lib/format';
import { Loading, OrderRow, Problem } from '@/components/ui';
import type { Order } from '@/lib/types';

const TABS = [['open', 'Open'], ['today', 'Due today'], ['late', 'Late'], ['ready', 'Ready to give'], ['balance', 'Balance left'], ['delivered', 'Delivered'], ['cancelled', 'Cancelled'], ['all', 'All']];
const SIZE = 50;
export default function Orders() {
  useLang();
  const params = useSearchParams(); const tab = params.get('tab') ?? 'open';
  const [q, setQ] = useState(''); const [search, setSearch] = useState(''); const [size, setSize] = useState(SIZE); const [tries, setTries] = useState(0);
  const [rows, setRows] = useState<Order[] | null>(null); const [err, setErr] = useState('');
  useEffect(() => { const t = setTimeout(() => { setSearch(safeSearch(q)); setSize(SIZE); }, 300); return () => clearTimeout(t); }, [q]);
  useEffect(() => { setSize(SIZE); }, [tab]);
  useEffect(() => {
    let live = true;
    (async () => {
      let r = supabase.from('orders_view').select('*');
      const t = today();
      if (search) {
        // A search looks in every order, whichever tab is open.
        r = /^\d{1,9}$/.test(search) ? r.or(`bill_no.eq.${search},customer_phone.ilike.*${search}*`) : r.or(`customer_name.ilike.*${search}*,customer_phone.ilike.*${search}*`);
      } else if (tab === 'cancelled') r = r.not('cancelled_at', 'is', null);
      else if (tab !== 'all') {
        r = r.is('cancelled_at', null);
        if (tab === 'balance') r = r.gt('balance', 0);
        else if (tab === 'delivered') r = r.not('delivered_on', 'is', null);
        else {
          r = r.is('delivered_on', null);
          if (tab === 'today') r = r.eq('delivery_date', t);
          if (tab === 'late') r = r.lt('delivery_date', t);
          if (tab === 'ready') r = r.eq('all_ready', true);
        }
      }
      const newest = search || ['delivered', 'cancelled', 'all'].includes(tab);
      const { data, error } = await (newest ? r.order('bill_no', { ascending: false }) : r.order('delivery_date').order('bill_no')).limit(size + 1);
      if (!live) return;
      if (error) setErr(errorText(error)); else { setErr(''); setRows(data as Order[]); }
    })();
    return () => { live = false; };
  }, [tab, search, size, tries]);
  return (
    <>
      <header className="head"><h1>{t('Orders & delivery')}</h1><Link className="btn main" href="/orders/new">{t('New order')}</Link></header>
      <input className="search" type="search" placeholder={t('Search by bill number, name or mobile')} aria-label={t('Search orders')} value={q} onChange={(e) => setQ(e.target.value)} />
      <nav className="tabs" aria-label={t('Order lists')}>{TABS.map(([k, l]) => <Link key={k} href={`/orders?tab=${k}`} onClick={() => setQ('')} aria-current={!search && tab === k ? 'page' : undefined}>{t(l)}</Link>)}</nav>
      {err ? <Problem text={err} retry={() => setTries(tries + 1)} /> : !rows ? <Loading /> : rows.length === 0 ? <p className="empty">{search ? t('No order found for "{x}".', { x: search }) : t('No orders in this list.')}</p>
        : <div className="rows">{rows.slice(0, size).map((o) => <OrderRow key={o.id} o={o} />)}</div>}
      {rows && rows.length > size && <button className="btn" onClick={() => setSize(size + SIZE)}>{t('Show more')}</button>}
    </>
  );
}
