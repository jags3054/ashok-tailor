'use client';
import { L, t, useLang } from '@/lib/lang';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { errorText, supabase } from '@/lib/supabase';
import { dmy, rupees } from '@/lib/format';
import { SETS, clean, tidySize } from '@/lib/garments';
import { CustomerForm } from '@/components/customer-form';
import { MeasureForm, MeasureView } from '@/components/measure';
import { useShop } from '@/components/shop';
import { Loading, Modal, OrderRow, Problem, Two } from '@/components/ui';
import type { Customer, MeasurementRow, Order, Values } from '@/lib/types';

export default function CustomerPage() {
  useLang();
  const { id } = useParams<{ id: string }>(); const router = useRouter(); const { owner, toast } = useShop();
  const [d, setD] = useState<{ c: Customer; m: MeasurementRow[]; o: Order[] } | null>(null); const [err, setErr] = useState('');
  const [edit, setEdit] = useState(false); const [del, setDel] = useState(false); const [fail, setFail] = useState(''); const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<{ set: string; sizes: Values; styles: Values; prev?: Values } | null>(null); const [history, setHistory] = useState('');
  const load = useCallback(async () => {
    if (!/^\d+$/.test(id)) { setErr('Customer not found.'); return; }
    const [c, m, o] = await Promise.all([supabase.from('customers').select('*').eq('id', id).maybeSingle(), supabase.from('measurements').select('*').eq('customer_id', id).order('id', { ascending: false }).limit(300),
      supabase.from('orders_view').select('*').eq('customer_id', id).order('bill_no', { ascending: false }).limit(200)]);
    const e = c.error || m.error || o.error;
    if (e) setErr(errorText(e)); else if (!c.data) setErr('Customer not found.'); else { setErr(''); setD({ c: c.data, m: m.data as MeasurementRow[], o: o.data as Order[] }); }
  }, [id]);
  useEffect(() => { load(); }, [load]);
  if (err) return <Problem text={err} retry={load} />;
  if (!d) return <Loading />;
  const latest = (k: string) => d.m.find((x) => x.set_key === k);
  const have = Object.keys(SETS).filter(latest), missing = Object.keys(SETS).filter((k) => !latest(k));
  const balance = d.o.reduce((n, o) => n + o.balance, 0);
  const openForm = (k: string) => { const l = latest(k); setFail(''); setForm({ set: k, sizes: l?.sizes ?? {}, styles: l?.styles ?? {}, prev: l?.sizes }); };
  async function saveSizes() {
    const sizes = Object.fromEntries(Object.entries(clean(form!.sizes)).map(([k, v]) => [k, tidySize(v)]));
    if (!Object.keys(sizes).length) return setFail('Write at least one size.');
    setBusy(true);
    const { error } = await supabase.from('measurements').insert({ customer_id: d!.c.id, set_key: form!.set, sizes, styles: clean(form!.styles) });
    setBusy(false);
    if (error) setFail(errorText(error)); else { setForm(null); toast('Measurements saved'); load(); }
  }
  async function remove() {
    setBusy(true); const { error } = await supabase.from('customers').delete().eq('id', d!.c.id); setBusy(false);
    if (error) setFail(errorText(error)); else router.replace('/customers');
  }
  const old = history ? d.m.filter((x) => x.set_key === history) : [];
  return (
    <>
      <header className="head"><div><h1>{d.c.name}</h1><p className="muted">{t('No.')} {d.c.id}{d.c.phone && <> | <a href={`tel:${d.c.phone}`}>{d.c.phone}</a></>}{d.c.address && ` | ${d.c.address}`}</p>{d.c.note && <p>{d.c.note}</p>}</div>
        <div className="actions"><button className="btn" onClick={() => setEdit(true)}>{t('Edit')}</button><Link className="btn main" href={`/orders/new?customer=${d.c.id}`}>{t('New order')}</Link></div></header>
      {balance > 0 && <p className="warn">{t('Balance left:')}{' '}<b>{rupees(balance)}</b></p>}
      <section><h2>{t('Measurements')}</h2>
        {have.length === 0 && <p className="muted">{t('No measurements yet. Add them here, or while taking an order.')}</p>}
        <div className="cards">{have.map((k) => { const l = latest(k)!; const n = d.m.filter((x) => x.set_key === k).length; return (
          <div className="card" key={k}><div className="item-head"><h3><Two en={SETS[k].en} mr={SETS[k].mr} /></h3><small className="muted">{dmy(l.created_at)}</small></div><MeasureView setKey={k} sizes={l.sizes} styles={l.styles} />
            <div className="actions"><button className="btn small" onClick={() => openForm(k)}>{t('Change sizes')}</button>{n > 1 && <button className="link" onClick={() => setHistory(k)}>{t('Old sizes')} ({n - 1})</button>}</div></div>); })}</div>
        {missing.length > 0 && <p className="chips">{t('Add')}: {missing.map((k) => <button className="btn small" key={k} onClick={() => openForm(k)}>{L(SETS[k])}</button>)}</p>}
      </section>
      <section><h2>{t('Orders')}</h2>{d.o.length ? <div className="rows">{d.o.map((o) => <OrderRow key={o.id} o={o} />)}</div> : <p className="muted">{t('No orders yet.')}</p>}</section>
      {owner && d.o.length === 0 && <button className="link danger" onClick={() => { setFail(''); setDel(true); }}>{t('Delete customer')}</button>}
      {edit && <CustomerForm customer={d.c} onClose={() => setEdit(false)} onSaved={() => { setEdit(false); toast('Customer saved'); load(); }} />}
      {form && <Modal title={`${L(SETS[form.set])}: ${t('sizes')}`} onClose={() => setForm(null)}><MeasureForm setKey={form.set} sizes={form.sizes} styles={form.styles} prev={form.prev} onSizes={(sizes) => setForm((x) => x && { ...x, sizes })} onStyles={(styles) => setForm((x) => x && { ...x, styles })} />
        {fail && <p className="err" role="alert">{t(fail)}</p>}<div className="actions"><button className="btn main" disabled={busy} onClick={saveSizes}>{t('Save sizes')}</button></div></Modal>}
      {history && <Modal title={`${L(SETS[history])}: ${t('Old sizes')}`} onClose={() => setHistory('')}>{old.slice(1).map((x) => <div className="part" key={x.id}><h3>{dmy(x.created_at)}</h3><MeasureView setKey={history} sizes={x.sizes} styles={x.styles} /></div>)}</Modal>}
      {del && <Modal title={t('Delete {x}?', { x: d.c.name })} onClose={() => setDel(false)}><p>{t('The customer and all their measurements will be deleted. This cannot be undone.')}</p>{fail && <p className="err" role="alert">{t(fail)}</p>}<div className="actions"><button className="btn red" disabled={busy} onClick={remove}>{t('Delete customer')}</button><button className="btn" onClick={() => setDel(false)}>{t('Keep')}</button></div></Modal>}
    </>
  );
}
