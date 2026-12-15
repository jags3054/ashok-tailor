'use client';
import { L, t } from '@/lib/lang';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { errorText, supabase } from '@/lib/supabase';
import { addDays, dmy, rupees, safeSearch, today, uuid } from '@/lib/format';
import { GARMENTS, SETS, clean, gname, looksWrong, tidySize } from '@/lib/garments';
import type { Customer, Measured, MeasurementRow, Order, OrderItem, Values } from '@/lib/types';
import { CustomerForm } from './customer-form';
import { MeasureForm } from './measure';
import { GarmentIcon } from './art';
import { useShop } from './shop';
import { Field, Modal, Two } from './ui';

type Part = Measured & { prev?: Values; source?: string; care?: boolean };
type Draft = { uid: string; id?: number; garment: string; description: string; design_no: string; quantity: string; rate: string; note: string; karigar_id: string; parts: Part[] };
const num = (s: string) => Number(s) || 0;

export function CustomerPicker({ onPick }: { onPick: (c: Customer) => void }) {
  const [q, setQ] = useState(''); const [found, setFound] = useState<Customer[] | null>(null); const [adding, setAdding] = useState(false); const [err, setErr] = useState('');
  useEffect(() => {
    const s = safeSearch(q); let live = true;
    if (!s) { setFound(null); return; }
    const t = setTimeout(async () => {
      const r = supabase.from('customers').select('*');
      const { data, error } = await (/^\d{1,9}$/.test(s) ? r.or(`id.eq.${s},phone.ilike.*${s}*`) : r.or(`name.ilike.*${s}*,phone.ilike.*${s}*`)).order('name').limit(8);
      if (!live) return;
      if (error) setErr(errorText(error)); else { setErr(''); setFound(data as Customer[]); }
    }, 250);
    return () => { live = false; clearTimeout(t); };
  }, [q]);
  return (
    <div className="picker">
      <div className="picker-top"><input className="search" type="search" autoFocus placeholder={t('Customer name, mobile or number')} aria-label={t('Find customer')} value={q} onChange={(e) => setQ(e.target.value)} />
        <button type="button" className="btn" onClick={() => setAdding(true)}>{t('New customer')}</button></div>
      {err && <p className="err" role="alert">{t(err)}</p>}
      {found && <div className="found">{found.map((c) => <button type="button" key={c.id} onClick={() => onPick(c)}><b>{c.name}</b><span>{c.phone || t('no mobile')}</span><small>{t('No.')} {c.id}</small></button>)}
        {found.length === 0 && <p className="muted">{t('No customer found. Add them with New customer.')}</p>}</div>}
      {adding && <CustomerForm start={q.trim()} onSaved={(c) => { setAdding(false); onPick(c); }} onClose={() => setAdding(false)} />}
    </div>
  );
}

export function OrderEditor({ order, items: saved, customer: first }: { order?: Order; items?: OrderItem[]; customer?: Customer }) {
  const { rates, settings, karigars, owner } = useShop();
  const router = useRouter();
  const [customer, setCustomer] = useState<Customer | null>(first ?? null);
  const [last, setLast] = useState<Record<string, MeasurementRow> | null>(null);
  const [items, setItems] = useState<Draft[]>(() => (saved ?? []).map((i) => ({
    uid: uuid(), id: i.id, garment: i.garment, description: i.description, design_no: i.design_no, quantity: String(i.quantity), rate: String(Number(i.rate)),
    note: i.note, karigar_id: i.karigar_id ? String(i.karigar_id) : '',
    parts: (GARMENTS[i.garment]?.sets ?? []).map((set) => { const m = i.measurements.find((x) => x.set === set); return { set, sizes: m?.sizes ?? {}, styles: m?.styles ?? {}, prev: m?.sizes }; }),
  })));
  const [f, setF] = useState(() => ({
    order_date: order?.order_date ?? today(), trial_date: order?.trial_date ?? '', delivery_date: order?.delivery_date ?? addDays(today(), settings.default_days),
    urgent: order?.urgent ?? false, note: order?.note ?? '', discount: order && Number(order.discount) ? String(Number(order.discount)) : '', advance: '', advance_method: 'cash' }));
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [ask, setAsk] = useState(''); const [removing, setRemoving] = useState<Draft | null>(null);
  const key = useRef(uuid()); const done = useRef(false); const dirty = useRef(false);
  const touch = () => { dirty.current = true; };

  useEffect(() => {
    if (!customer) return;
    let live = true; setLast(null);
    supabase.from('measurements').select('*').eq('customer_id', customer.id).order('id', { ascending: false }).limit(300).then(({ data, error }) => {
      if (!live) return;
      if (error) { setErr(errorText(error)); return; }
      const m: Record<string, MeasurementRow> = {};
      for (const r of data as MeasurementRow[]) m[r.set_key] ??= r;
      setLast(m);
    });
    return () => { live = false; };
  }, [customer]);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty.current && !done.current) e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);

  // How much is already promised for the chosen day, so the shop does not over-promise.
  const [load, setLoad] = useState<{ orders: number; pieces: number } | null>(null);
  useEffect(() => {
    let live = true; setLoad(null);
    if (!/^20\d\d-/.test(f.delivery_date)) return;
    let q = supabase.from('orders_view').select('items').eq('delivery_date', f.delivery_date).is('delivered_on', null).is('cancelled_at', null);
    if (order) q = q.neq('id', order.id);
    q.limit(500).then(({ data }) => { if (live && data) setLoad({ orders: data.length, pieces: (data as Pick<Order, 'items'>[]).reduce((n, o) => n + o.items.reduce((m, i) => m + i.quantity, 0), 0) }); });
    return () => { live = false; };
  }, [f.delivery_date, order]);

  function prefill(set: string): Part {
    const typed = (k: string) => items.flatMap((i) => i.parts).find((p) => p.set === k && Object.keys(clean(p.sizes)).length);
    const inOrder = typed(set);
    if (inOrder) return { set, sizes: { ...inOrder.sizes }, styles: { ...inOrder.styles }, prev: inOrder.prev, source: t('Same sizes as above in this order') };
    const mine = last?.[set];
    if (mine) return { set, sizes: { ...mine.sizes }, styles: { ...mine.styles }, prev: mine.sizes, source: t('Last measured {d}', { d: dmy(mine.created_at) }) };
    const from = SETS[set].from; const other = from ? typed(from) ?? last?.[from] : undefined;
    if (from && other) {
      const keys = SETS[set].fields.map((x) => x.key).filter((k) => k !== 'length' && other.sizes[k]);
      return { set, sizes: Object.fromEntries(keys.map((k) => [k, other.sizes[k]])), styles: {}, source: t('Filled from {x} sizes. Measure the length and check the rest.', { x: L(SETS[from]) }), care: true };
    }
    return { set, sizes: {}, styles: {} };
  }
  function add(g: string) {
    touch();
    setItems((x) => [...x, { uid: uuid(), garment: g, description: '', design_no: '', quantity: '1', rate: rates[g] ? String(rates[g]) : '', note: '', karigar_id: '', parts: GARMENTS[g].sets.map(prefill) }]);
  }
  const edit = (uid: string, change: Partial<Draft>) => { touch(); setItems((x) => x.map((i) => i.uid === uid ? { ...i, ...change } : i)); };
  const editPart = (uid: string, set: string, change: Partial<Part>) => { touch(); setItems((x) => x.map((i) => i.uid === uid ? { ...i, parts: i.parts.map((p) => p.set === set ? { ...p, ...change } : p) } : i)); };
  const setForm = (k: keyof typeof f, v: string | boolean) => { touch(); setF((x) => ({ ...x, [k]: v })); };

  const sum = useMemo(() => {
    const sub = items.reduce((n, i) => n + num(i.quantity) * num(i.rate), 0);
    const rate = order ? Number(order.gst_rate) : settings.gst_enabled ? Number(settings.gst_rate) : 0;
    const net = Math.max(0, sub - num(f.discount)); const gst = Math.round(net * rate + 1e-6) / 100; const total = Math.round(net + gst + 1e-9);
    const paid = order ? Number(order.paid) : num(f.advance);
    return { sub, rate, gst, total, paid, balance: total - paid };
  }, [items, f.discount, f.advance, order, settings]);

  function problem(): string {
    if (!customer) return 'Choose a customer first.';
    if (!items.length) return 'Add at least one garment.';
    for (const i of items) {
      if (!/^\d+$/.test(i.quantity) || num(i.quantity) < 1) return t('Write the quantity for {x}.', { x: gname(i.garment) });
      if (i.rate.trim() === '' || !(Number(i.rate) >= 0)) return t('Write the rate for {x}.', { x: gname(i.garment) });
      if (i.garment === 'other' && !i.description.trim()) return 'Write what the alteration or other work is.';
    }
    if (!f.delivery_date) return 'Choose a delivery date.';
    if (f.delivery_date < f.order_date) return 'The delivery date is before the order date.';
    if (f.trial_date && (f.trial_date < f.order_date || f.trial_date > f.delivery_date)) return 'The trial date must be between the order date and the delivery date.';
    if (num(f.discount) < 0 || num(f.advance) < 0 || num(f.discount) > sum.sub) return 'Check the discount and advance.';
    if (sum.balance < 0) return order ? t('The customer has already paid {x}, which is more than this new total.', { x: rupees(sum.paid) }) : 'The advance is more than the total.';
    return '';
  }
  async function save(sure = false) {
    const p = problem(); setErr(p); setAsk('');
    if (p) return;
    const empty = items.flatMap((i) => i.parts.filter((x) => !Object.keys(clean(x.sizes)).length).map((x) => L(SETS[x.set])));
    const odd = items.flatMap((i) => i.parts.flatMap((x) => SETS[x.set].fields.filter((fl) => looksWrong(x.sizes[fl.key] ?? '')).map((fl) => `${L(SETS[x.set])} ${L(fl)} "${x.sizes[fl.key]}"`)));
    const noLength = items.flatMap((i) => i.parts.filter((x) => Object.keys(clean(x.sizes)).length && !x.sizes.length?.trim()).map((x) => L(SETS[x.set])));
    if (!sure && (empty.length || odd.length || noLength.length)) {
      setAsk([empty.length ? t('No sizes written for: {x}.', { x: [...new Set(empty)].join(', ') }) : '', noLength.length ? t('Length is missing for: {x}.', { x: [...new Set(noLength)].join(', ') }) : '', odd.length ? t('Check these sizes: {x}.', { x: odd.join(', ') }) : ''].filter(Boolean).join(' ')); return;
    }
    setBusy(true);
    const tidy = (v: Values) => Object.fromEntries(Object.entries(clean(v)).map(([k, x]) => [k, tidySize(x)]));
    try {
      const { data, error } = await supabase.rpc('save_order', { p: {
        ...f, id: order?.id ?? '', client_key: order ? '' : key.current, customer_id: customer!.id,
        items: items.map((i) => ({ id: i.id ?? '', garment: i.garment, description: i.description.trim(), design_no: i.design_no.trim(), quantity: num(i.quantity), rate: num(i.rate), note: i.note.trim(), karigar_id: i.karigar_id,
          measurements: i.parts.map((x) => ({ set: x.set, sizes: tidy(x.sizes), styles: clean(x.styles) })).filter((x) => Object.keys(x.sizes).length || Object.keys(x.styles).length) })) } });
      if (error) throw error;
      done.current = true;
      router.replace(`/orders/${data}${order ? '' : '?new=1'}`);
    } catch (x) { setErr(errorText(x)); setBusy(false); }
  }

  return (
    <div className="editor">
      <div className="editor-main">
        <section className="card">
          <h2>{t('Customer')}</h2>
          {customer ? <div className="chosen"><div><b>{customer.name}</b><span>{customer.phone || t('No mobile number')}</span><small>{t('No.')} {customer.id}</small></div>
            {!order && items.length === 0 && <button type="button" className="link" onClick={() => setCustomer(null)}>{t('Change')}</button>}</div> : <CustomerPicker onPick={setCustomer} />}
        </section>
        {items.map((i, n) => (
          <section className="card item" key={i.uid}>
            <div className="item-head"><h2><GarmentIcon name={i.garment} />{n + 1}. <Two en={GARMENTS[i.garment].en} mr={GARMENTS[i.garment].mr} /></h2><button type="button" className="link danger" onClick={() => setRemoving(i)}>{t('Remove')}</button></div>
            <div className="grid4">
              <Field label="Quantity"><input inputMode="numeric" value={i.quantity} onFocus={(e) => e.target.select()} onChange={(e) => edit(i.uid, { quantity: e.target.value.replace(/\D/g, '') })} /></Field>
              <Field label="Rate (₹)"><input inputMode="decimal" value={i.rate} onFocus={(e) => e.target.select()} onChange={(e) => edit(i.uid, { rate: e.target.value.replace(/[^\d.]/g, '') })} /></Field>
              <Field label="Amount"><output>{rupees(num(i.quantity) * num(i.rate))}</output></Field>
              <Field label="Karigar"><select value={i.karigar_id} onChange={(e) => edit(i.uid, { karigar_id: e.target.value })}><option value="">{t('Not decided')}</option>{karigars.filter((k) => k.active || String(k.id) === i.karigar_id).map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}</select></Field>
            </div>
            {i.parts.map((p) => <div className="part" key={p.set}>
              <h3><Two en={SETS[p.set].en} mr={SETS[p.set].mr} />{p.source && <small className={p.care ? 'care' : ''}>{p.source}</small>}</h3>
              <MeasureForm setKey={p.set} sizes={p.sizes} styles={p.styles} prev={p.prev} onSizes={(sizes) => editPart(i.uid, p.set, { sizes })} onStyles={(styles) => editPart(i.uid, p.set, { styles })} />
            </div>)}
            <div className="grid3">
              <Field label={i.garment === 'other' ? 'What work?' : 'Description on bill'}><input value={i.description} onChange={(e) => edit(i.uid, { description: e.target.value })} /></Field>
              <Field label="Design / image no."><input value={i.design_no} onChange={(e) => edit(i.uid, { design_no: e.target.value })} /></Field>
              <Field label="Note for karigar"><input value={i.note} onChange={(e) => edit(i.uid, { note: e.target.value })} /></Field>
            </div>
          </section>))}
        {customer && (last ? <section className="card add"><h2>{t(items.length ? 'Add another garment' : 'What are they stitching?')}</h2>
          <div className="garments">{Object.entries(GARMENTS).map(([k, g]) => <button type="button" key={k} onClick={() => add(k)}><GarmentIcon name={k} /><b>{L(g)}</b></button>)}</div>
          {owner && Object.values(rates).every((r) => !r) && <p className="muted">{t('Tip: save your usual rates in Settings and they fill in by themselves.')}</p>}</section>
          : !err && <p className="empty">{t('Loading measurements…')}</p>)}
      </div>
      <aside className="card bill-side">
        <h2>{t('Bill')}</h2>
        <div className="form">
          <Field label="Order date"><input type="date" value={f.order_date} onChange={(e) => setForm('order_date', e.target.value)} /></Field>
          <Field label="Trial date"><input type="date" value={f.trial_date} min={f.order_date} onChange={(e) => setForm('trial_date', e.target.value)} /></Field>
          <Field label="Delivery date" hint={load && (load.pieces ? t('Already due that day: {n} pieces ({o} orders)', { o: load.orders, n: load.pieces }) : t('Nothing else due that day'))}><input type="date" value={f.delivery_date} min={f.order_date} onChange={(e) => setForm('delivery_date', e.target.value)} /></Field>
          <label className="check"><input type="checkbox" checked={f.urgent} onChange={(e) => setForm('urgent', e.target.checked)} />{' '}{t('Urgent')}</label>
          <Field label="Discount (₹)"><input inputMode="decimal" value={f.discount} onChange={(e) => setForm('discount', e.target.value.replace(/[^\d.]/g, ''))} /></Field>
          {!order && <><Field label="Advance (₹)"><input inputMode="decimal" value={f.advance} onChange={(e) => setForm('advance', e.target.value.replace(/[^\d.]/g, ''))} /></Field>
            {num(f.advance) > 0 && <Field label="Advance by"><select value={f.advance_method} onChange={(e) => setForm('advance_method', e.target.value)}><option value="cash">{t('Cash')}</option><option value="upi">{t('UPI')}</option><option value="card">{t('Card')}</option></select></Field>}</>}
          <Field label="Order note" wide><input value={f.note} onChange={(e) => setForm('note', e.target.value)} /></Field>
        </div>
        <dl className="sums">
          <div><dt>{t('Amount')}</dt><dd>{rupees(sum.sub)}</dd></div>
          {num(f.discount) > 0 && <div><dt>{t('Discount')}</dt><dd>-{rupees(num(f.discount))}</dd></div>}
          {sum.rate > 0 && <div><dt>GST {sum.rate}%</dt><dd>{rupees(sum.gst)}</dd></div>}
          <div className="total"><dt>{t('Total')}</dt><dd>{rupees(sum.total)}</dd></div>
          {sum.paid > 0 && <div><dt>{t(order ? 'Paid' : 'Advance')}</dt><dd>{rupees(sum.paid)}</dd></div>}
          <div><dt>{t('Balance')}</dt><dd>{rupees(sum.balance)}</dd></div>
        </dl>
        {err && <p className="err" role="alert">{t(err)}</p>}
        <button type="button" className="btn main big" disabled={busy} onClick={() => save()}>{t(busy ? 'Saving…' : order ? 'Save changes' : 'Save order')}</button>
      </aside>
      {ask && <Modal title="Save without this?" onClose={() => setAsk('')}><p>{ask}</p><div className="actions"><button className="btn main" onClick={() => setAsk('')}>{t('Go back and fill')}</button><button className="btn" onClick={() => save(true)}>{t('Save anyway')}</button></div></Modal>}
      {removing && <Modal title={t('Remove {x}?', { x: gname(removing.garment) })} onClose={() => setRemoving(null)}><p>{t(removing.id ? 'It will be taken off this bill when you save the changes.' : 'The sizes typed here will be lost.')}</p>
        <div className="actions"><button className="btn red" onClick={() => { touch(); setItems(items.filter((x) => x.uid !== removing.uid)); setRemoving(null); }}>{t('Remove')}</button><button className="btn" onClick={() => setRemoving(null)}>{t('Keep')}</button></div></Modal>}
    </div>
  );
}
