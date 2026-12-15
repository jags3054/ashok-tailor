'use client';
import { t, useLang } from '@/lib/lang';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { errorText, supabase } from '@/lib/supabase';
import { safeSearch } from '@/lib/format';
import { CustomerForm } from '@/components/customer-form';
import { Loading, Problem } from '@/components/ui';
import type { Customer } from '@/lib/types';

export default function Customers() {
  useLang();
  const router = useRouter(); const [q, setQ] = useState(''); const [size, setSize] = useState(50); const [rows, setRows] = useState<Customer[] | null>(null);
  const [err, setErr] = useState(''); const [adding, setAdding] = useState(false); const [tries, setTries] = useState(0);
  useEffect(() => {
    let live = true; const s = safeSearch(q);
    const t = setTimeout(async () => {
      let r = supabase.from('customers').select('*');
      if (s) r = /^\d{1,9}$/.test(s) ? r.or(`id.eq.${s},phone.ilike.*${s}*`) : r.or(`name.ilike.*${s}*,phone.ilike.*${s}*`);
      const { data, error } = await (s ? r.order('name') : r.order('id', { ascending: false })).limit(size + 1);
      if (!live) return;
      if (error) setErr(errorText(error)); else { setErr(''); setRows(data as Customer[]); }
    }, s ? 250 : 0);
    return () => { live = false; clearTimeout(t); };
  }, [q, size, tries]);
  return (
    <>
      <header className="head"><h1>{t('Customers')}</h1><button className="btn main" onClick={() => setAdding(true)}>{t('New customer')}</button></header>
      <input className="search" type="search" placeholder={t('Search by name, mobile or customer number')} aria-label={t('Search customers')} value={q} onChange={(e) => setQ(e.target.value)} />
      {err ? <Problem text={err} retry={() => setTries(tries + 1)} /> : !rows ? <Loading /> : rows.length === 0 ? <p className="empty">{t(q ? 'No customer found.' : 'No customers yet. Add the first one with New customer.')}</p>
        : <div className="rows">{rows.slice(0, size).map((c) => <Link className="row cust" key={c.id} href={`/customers/${c.id}`}><span className="billno">{c.id}</span><span className="who"><b>{c.name}</b><small>{c.address}</small></span><span>{c.phone}</span></Link>)}</div>}
      {rows && rows.length > size && <button className="btn" onClick={() => setSize(size + 50)}>{t('Show more')}</button>}
      {adding && <CustomerForm start={q.trim()} onClose={() => setAdding(false)} onSaved={(c) => router.push(`/customers/${c.id}`)} />}
    </>
  );
}
