'use client';
import { L, t, useLang } from '@/lib/lang';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { errorText, supabase } from '@/lib/supabase';
import { dmy, rupees, uuid } from '@/lib/format';
import { STAGES, GARMENTS, SETS } from '@/lib/garments';
import { trackUrl } from '@/lib/links';
import { message, waLink, type MessageKind } from '@/lib/whatsapp';
import { useOrder } from '@/lib/use-order';
import { GarmentIcon } from '@/components/art';
import { useShop } from '@/components/shop';
import { MeasureView } from '@/components/measure';
import { DueTag, Field, Loading, Modal, Problem, Tape, Two } from '@/components/ui';
import type { Payment } from '@/lib/types';

const KIND = { advance: 'Advance', payment: 'Payment', refund: 'Returned' };
const METHOD = { cash: 'Cash', upi: 'UPI', card: 'Card' };
export default function OrderPage() {
  useLang();
  const { id } = useParams<{ id: string }>(); const fresh = useSearchParams().get('new') === '1';
  const { data, err, load } = useOrder(id); const { owner, settings, karigars, toast } = useShop();
  const [dialog, setDialog] = useState<'pay' | 'deliver' | 'cancel' | null>(null); const [del, setDel] = useState<Payment | null>(null);
  const [amount, setAmount] = useState(''); const [method, setMethod] = useState('cash'); const [refund, setRefund] = useState(true);
  const [busy, setBusy] = useState(false); const [fail, setFail] = useState(''); const key = useRef('');
  if (err && !data) return <Problem text={err} retry={load} />;
  if (!data) return <Loading />;
  const { order: o, items, payments } = data; const open = !o.cancelled_at; const delivered = Boolean(o.delivered_on);

  const start = (d: 'pay' | 'deliver' | 'cancel') => { key.current = uuid(); setFail(''); setMethod('cash'); setAmount(o.balance > 0 ? String(Number(o.balance)) : ''); setDialog(d); };
  async function run(work: () => PromiseLike<{ error: unknown }>, ok: string) {
    setBusy(true); setFail('');
    const { error } = await work();
    setBusy(false);
    if (error) { setFail(errorText(error)); return false; }
    setDialog(null); setDel(null); toast(ok); await load(); return true;
  }
  const settle = (deliver: boolean) => run(() => supabase.rpc('settle_order', { p_order: o.id, p_amount: Number(amount) || 0, p_method: method, p_deliver: deliver, p_key: key.current }), deliver ? 'Marked as delivered' : 'Payment saved');
  async function change(item: number, row: object) {
    const { error } = await supabase.from('order_items').update(row).eq('id', item);
    if (error) toast(errorText(error), true); else load();
  }
  const kinds: { k: MessageKind; label: string }[] = [{ k: 'booked', label: 'Send bill' }];
  if (!delivered && o.trial_date) kinds.push({ k: 'trial', label: 'Trial ready' });
  if (!delivered) kinds.push({ k: 'ready', label: 'Clothes ready' });
  if (o.balance > 0) kinds.push({ k: 'balance', label: 'Balance reminder' });
  const payFields = <><Field label="Amount received (₹)"><input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} /></Field>
    <Field label="Paid by"><select value={method} onChange={(e) => setMethod(e.target.value)}><option value="cash">{t('Cash')}</option><option value="upi">{t('UPI')}</option><option value="card">{t('Card')}</option></select></Field></>;

  return (
    <>
      {fresh && <p className="ok saved" role="status">{t('Order saved. Print the bill for the customer and the slip for the karigar.')}</p>}
      <header className="head"><div><h1>{t('Bill')} {o.bill_no}</h1><p><Link href={`/customers/${o.customer_id}`}><b>{o.customer_name}</b></Link> {o.customer_phone && <a href={`tel:${o.customer_phone}`}>{o.customer_phone}</a>}</p><p className="tags"><DueTag o={o} /></p></div>
        <div className="actions"><Link className="btn" href={`/orders/${o.id}/bill`}>{t('Print bill')}</Link><Link className="btn" href={`/orders/${o.id}/slip`}>{t('Print slip')}</Link>
          {open && <Link className="btn" href={`/orders/${o.id}/edit`}>{t('Change')}</Link>}
          {open && o.balance > 0 && <button className="btn" onClick={() => start('pay')}>{t('Take payment')}</button>}
          {open && !delivered && <button className="btn main" onClick={() => start('deliver')}>{t('Deliver')}</button>}</div></header>
      {open && <Tape items={o.items} labels />}
      <div className="two">
        <div>
          {items.map((i) => (
            <section className="card" key={i.id}>
              <div className="item-head"><h2><GarmentIcon name={i.garment} /><Two en={GARMENTS[i.garment]?.en ?? i.garment} mr={GARMENTS[i.garment]?.mr ?? ''} /> × {i.quantity}</h2><b>{rupees(i.amount)}</b></div>
              {(i.description || i.design_no || i.note) && <p className="muted">{[i.description, i.design_no && `${t('Design')} ${i.design_no}`, i.note && `${t('Note')}: ${i.note}`].filter(Boolean).join(' | ')}</p>}
              {open && <div className="grid2">
                <Field label="Stage"><select value={i.stage} onChange={(e) => change(i.id, { stage: e.target.value })}>{STAGES.map((s) => <option key={s.key} value={s.key}>{L(s)}</option>)}</select></Field>
                <Field label="Karigar"><select value={i.karigar_id ?? ''} onChange={(e) => change(i.id, { karigar_id: e.target.value ? Number(e.target.value) : null })}><option value="">{t('Not decided')}</option>{karigars.filter((k) => k.active || k.id === i.karigar_id).map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}</select></Field>
              </div>}
              {i.measurements.map((m) => <div key={m.set} className="part"><h3>{SETS[m.set] && <Two en={SETS[m.set].en} mr={SETS[m.set].mr} />}</h3><MeasureView setKey={m.set} sizes={m.sizes} styles={m.styles} /></div>)}
            </section>))}
        </div>
        <div>
          <section className="card"><h2>{t('Money')}</h2>
            <dl className="sums"><div><dt>{t('Amount')}</dt><dd>{rupees(o.subtotal)}</dd></div>
              {Number(o.discount) > 0 && <div><dt>{t('Discount')}</dt><dd>-{rupees(o.discount)}</dd></div>}
              {Number(o.gst_rate) > 0 && <div><dt>GST {Number(o.gst_rate)}%</dt><dd>{rupees(o.gst_amount)}</dd></div>}
              <div className="total"><dt>{t('Total')}</dt><dd>{rupees(o.total)}</dd></div><div><dt>{t('Paid')}</dt><dd>{rupees(o.paid)}</dd></div><div className={o.balance > 0 ? 'due' : ''}><dt>{t('Balance')}</dt><dd>{rupees(o.balance)}</dd></div></dl>
            {payments.length > 0 && <ul className="pays">{payments.map((p) => <li key={p.id}><span>{dmy(p.paid_on)}</span><span>{t(KIND[p.kind])}, {t(METHOD[p.method])}</span><b>{rupees(p.amount)}</b>
              {owner && open && <button className="link danger" onClick={() => { setFail(''); setDel(p); }} aria-label={`${t('Delete payment')} ${rupees(p.amount)}`}>{t('Delete')}</button>}</li>)}</ul>}
          </section>
          <section className="card"><h2>{t('Dates')}</h2><dl className="sums"><div><dt>{t('Order')}</dt><dd>{dmy(o.order_date)}</dd></div>{o.trial_date && <div><dt>{t('Trial')}</dt><dd>{dmy(o.trial_date)}</dd></div>}<div><dt>{t('Delivery')}</dt><dd>{dmy(o.delivery_date)}</dd></div></dl>{o.note && <p>{t('Note')}: {o.note}</p>}</section>
          {open && <section className="card"><h2>{t('Customer page')}</h2><p className="muted">{t('The customer sees this after scanning the bill.')}</p><div className="actions"><a className="btn" target="_blank" rel="noreferrer" href={`/track/${o.track_code}`}>{t('Open')}</a>{!trackUrl(o) && <p className="hint">{t('The QR and link appear on bills once the app is online.')}</p>}</div></section>}
          {open && <section className="card"><h2>{t('WhatsApp')}</h2>{o.customer_phone ? <div className="stack">{kinds.map(({ k, label }) => <a key={k} className="btn" target="_blank" rel="noreferrer" href={waLink(o.customer_phone, message(k, o, settings))}>{t(label)}</a>)}</div> : <p className="muted">{t('Add a mobile number to the customer to send messages.')}</p>}</section>}
          {open && owner && <button className="link danger" onClick={() => start('cancel')}>{t('Cancel this order')}</button>}
        </div>
      </div>
      {dialog === 'pay' && <Modal title="Take payment" onClose={() => setDialog(null)}><form className="form" onSubmit={(e) => { e.preventDefault(); if (Number(amount) > 0) settle(false); else setFail('Write the amount received.'); }}>
        <p className="wide">{t('Balance:')}{' '}<b>{rupees(o.balance)}</b></p>{payFields}{fail && <p className="err" role="alert">{t(fail)}</p>}<div className="actions"><button className="btn main" disabled={busy}>{t('Save payment')}</button></div></form></Modal>}
      {dialog === 'deliver' && <Modal title={t('Deliver bill {n}', { n: o.bill_no })} onClose={() => setDialog(null)}><form className="form" onSubmit={(e) => { e.preventDefault(); settle(true); }}>
        {!o.all_ready && <p className="warn wide">{t('Some garments are not marked ready yet. This marks all of them as delivered.')}</p>}
        {o.balance > 0 ? <><p className="wide">{t('Balance:')}{' '}<b>{rupees(o.balance)}</b></p>{payFields}{Number(amount) < o.balance && <p className="warn wide">{t('{x} will stay as balance.', { x: rupees(o.balance - (Number(amount) || 0)) })}</p>}</> : <p className="wide">{t('The bill is fully paid.')}</p>}
        {fail && <p className="err" role="alert">{t(fail)}</p>}<div className="actions"><button className="btn main" disabled={busy}>{t(o.balance > 0 && Number(amount) > 0 ? 'Save payment and deliver' : 'Deliver')}</button></div></form></Modal>}
      {dialog === 'cancel' && <Modal title={t('Cancel bill {n}?', { n: o.bill_no })} onClose={() => setDialog(null)}><div className="form">
        <p className="wide">{t('The order stays in the Cancelled list. This cannot be undone.')}</p>
        {o.paid > 0 && <Field label={t('{x} was already paid', { x: rupees(o.paid) })} wide><select value={refund ? 'y' : 'n'} onChange={(e) => setRefund(e.target.value === 'y')}><option value="y">{t('Returned to the customer')}</option><option value="n">{t('Kept by the shop')}</option></select></Field>}
        {o.paid > 0 && refund && <Field label="Returned by" wide><select value={method} onChange={(e) => setMethod(e.target.value)}><option value="cash">{t('Cash')}</option><option value="upi">{t('UPI')}</option><option value="card">{t('Card')}</option></select></Field>}
        {fail && <p className="err" role="alert">{t(fail)}</p>}
        <div className="actions"><button className="btn red" disabled={busy} onClick={() => run(() => supabase.rpc('cancel_order', { p_order: o.id, p_refund: refund, p_method: method }), 'Order cancelled')}>{t('Cancel order')}</button><button className="btn" onClick={() => setDialog(null)}>{t('Keep order')}</button></div></div></Modal>}
      {del && <Modal title="Delete this payment?" onClose={() => setDel(null)}><p>{t('{x} from {d} will be removed and the balance goes up. Use this only for a wrong entry.', { x: rupees(del.amount), d: dmy(del.paid_on) })}</p>{fail && <p className="err" role="alert">{t(fail)}</p>}
        <div className="actions"><button className="btn red" disabled={busy} onClick={() => run(() => supabase.from('payments').delete().eq('id', del.id), 'Payment deleted')}>{t('Delete payment')}</button><button className="btn" onClick={() => setDel(null)}>{t('Keep')}</button></div></Modal>}
    </>
  );
}
