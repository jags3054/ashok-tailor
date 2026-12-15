'use client';
import { L, t, useLang } from '@/lib/lang';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { errorText, supabase } from '@/lib/supabase';
import { STAGES, gname } from '@/lib/garments';
import { useShop } from '@/components/shop';
import { DueTag, Loading, Problem, Two } from '@/components/ui';
import type { Stage } from '@/lib/types';

type Job = { id: number; garment: string; description: string; quantity: number; stage: Stage; karigar_id: number | null;
  orders: { id: number; bill_no: number; delivery_date: string; delivered_on: null; cancelled_at: null; urgent: boolean; customers: { name: string } } };
export default function Work() {
  useLang();
  const { karigars, toast } = useShop(); const [jobs, setJobs] = useState<Job[] | null>(null); const [err, setErr] = useState(''); const [who, setWho] = useState('');
  const load = useCallback(async () => {
    const { data, error } = await supabase.from('order_items').select('id,garment,description,quantity,stage,karigar_id,orders!inner(id,bill_no,delivery_date,delivered_on,cancelled_at,urgent,customers(name))')
      .neq('stage', 'delivered').is('orders.cancelled_at', null).order('id').limit(1000);
    if (error) setErr(errorText(error)); else { setErr(''); setJobs(data as unknown as Job[]); }
  }, []);
  useEffect(() => { load(); }, [load]);
  if (err) return <Problem text={err} retry={load} />;
  if (!jobs) return <Loading />;
  async function change(j: Job, row: Partial<Pick<Job, 'stage' | 'karigar_id'>>) {
    setJobs((x) => x!.map((a) => a.id === j.id ? { ...a, ...row } : a));
    const { error } = await supabase.from('order_items').update(row).eq('id', j.id);
    if (error) { toast(errorText(error), true); load(); }
  }
  const count = (id: number | null) => jobs.filter((j) => j.karigar_id === id && j.stage !== 'ready').reduce((n, j) => n + j.quantity, 0);
  const shown = jobs.filter((j) => who === '' || (who === 'none' ? !j.karigar_id : j.karigar_id === Number(who)))
    .sort((a, b) => Number(b.orders.urgent) - Number(a.orders.urgent) || a.orders.delivery_date.localeCompare(b.orders.delivery_date));
  return (
    <>
      <header className="head"><h1>{t('Work')}</h1><label className="inline">{t('Karigar')}{' '}<select value={who} onChange={(e) => setWho(e.target.value)}><option value="">{t('Everyone')}</option><option value="none">{t('Not decided')} ({count(null)})</option>
        {karigars.filter((k) => k.active || count(k.id)).map((k) => <option key={k.id} value={k.id}>{k.name} ({t('{n} pieces', { n: count(k.id) })})</option>)}</select></label></header>
      <div className="board">{STAGES.slice(0, 4).map((s, n) => { const list = shown.filter((j) => j.stage === s.key); return (
        <section key={s.key}><h2><Two en={s.en} mr={s.mr} /> <span className="n">{list.reduce((t, j) => t + j.quantity, 0)}</span></h2>
          {list.map((j) => <div className="job" key={j.id}>
            <Link href={`/orders/${j.orders.id}`}><b>{gname(j.garment)} × {j.quantity}</b><span>{j.orders.bill_no}, {j.orders.customers.name}</span>{j.description && <small>{j.description}</small>}</Link>
            <p className="tags"><DueTag o={j.orders} /></p>
            <select aria-label={`${t('Karigar')} ${j.orders.bill_no} ${gname(j.garment)}`} value={j.karigar_id ?? ''} onChange={(e) => change(j, { karigar_id: e.target.value ? Number(e.target.value) : null })}><option value="">{t('Karigar not decided')}</option>{karigars.filter((k) => k.active || k.id === j.karigar_id).map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}</select>
            <div className="move">{n > 0 && <button className="btn small" aria-label={`${t('Back')}: ${L(STAGES[n - 1])}`} onClick={() => change(j, { stage: STAGES[n - 1].key })}>{t('Back')}</button>}
              {n < 3 && <button className="btn small main" onClick={() => change(j, { stage: STAGES[n + 1].key })}>{t('To {x}', { x: L(STAGES[n + 1]) })}</button>}</div></div>)}
          {list.length === 0 && <p className="muted">{t('Nothing here')}</p>}</section>); })}</div>
    </>
  );
}
