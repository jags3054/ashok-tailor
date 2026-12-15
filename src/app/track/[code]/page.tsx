'use client';
import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { errorText, supabase } from '@/lib/supabase';
import { dmy, rupees } from '@/lib/format';
import { L, setLang, t, useLang } from '@/lib/lang';
import { upiUrl } from '@/lib/links';
import { STAGES, gname } from '@/lib/garments';
import { GarmentIcon, Master } from '@/components/art';
import { LangSwitch } from '@/components/lang-switch';
import { Qr } from '@/components/qr';
import { Loading, Problem, Tape } from '@/components/ui';
import type { ItemSummary } from '@/lib/types';

type Tracked = { shop: { name: string; name_mr: string; phone: string; address: string; upi_id: string; language: 'en' | 'mr' }; bill_no: number; name: string; order_date: string; trial_date: string | null;
  delivery_date: string; delivered_on: string | null; cancelled: boolean; total: number; paid: number; balance: number; items: ItemSummary[] };
const SAY = ['Your clothes are being cut', 'Your clothes are being stitched', 'Your clothes are at the trial stage', 'Your clothes are ready', 'Your clothes have been delivered'];

export default function Track() {
  const lang = useLang(); const { code } = useParams<{ code: string }>();
  const [o, setO] = useState<Tracked | null>(null); const [err, setErr] = useState('');
  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc('track_order', { p_code: code });
    if (error) return setErr(errorText(error));
    if (!data) return setErr('This order link is not correct. Scan the QR on your bill again.');
    setErr(''); setO(data as Tracked);
    let chosen = null; try { chosen = localStorage.getItem('lang'); } catch { /* use the shop's language */ }
    if (!chosen) setLang((data as Tracked).shop.language);
  }, [code]);
  useEffect(() => {
    load();
    const again = () => { if (document.visibilityState === 'visible') load(); };
    document.addEventListener('visibilitychange', again);
    return () => document.removeEventListener('visibilitychange', again);
  }, [load]);
  if (!o) return <main className="gate">{err ? <div className="gate-box"><Problem text={err} retry={load} /></div> : <Loading />}</main>;
  const step = Math.min(...o.items.map((i) => STAGES.findIndex((s) => s.key === i.stage)));
  const pay = o.cancelled ? '' : upiUrl(o.shop, o.bill_no, Number(o.balance));
  const call = o.shop.phone.replace(/[^\d+]/g, '');
  return (
    <main className="track"><div className="track-in">
      <header className="track-head"><div><LangSwitch /><p className="track-shop">{lang === 'mr' ? o.shop.name_mr || o.shop.name : o.shop.name}</p><p>{t('Bill')} {o.bill_no}</p></div><Master className="track-man" /></header>
      <section className="card"><p className="muted">{t('Hello {x}', { x: o.name })}</p><h1>{t(o.cancelled ? 'This order is cancelled' : SAY[step])}</h1>
        {!o.cancelled && <Tape items={o.items} labels />}
        <dl className="sums">{o.trial_date && !o.delivered_on && <div><dt>{t('Trial date')}</dt><dd>{dmy(o.trial_date)}</dd></div>}<div><dt>{t(o.delivered_on ? 'Delivered' : 'Delivery date')}</dt><dd>{dmy(o.delivered_on ?? o.delivery_date)}</dd></div></dl></section>
      <section className="card"><h2>{t('Your order')}</h2><ul className="track-items">{o.items.map((i, n) => { const s = STAGES.find((x) => x.key === i.stage)!; return <li key={n}><GarmentIcon name={i.garment} /><b>{gname(i.garment)} × {i.quantity}</b>{!o.cancelled && <span className={'tag' + (i.stage === 'ready' || i.stage === 'delivered' ? ' green' : '')}>{L(s)}</span>}</li>; })}</ul></section>
      {!o.cancelled && <section className="card"><h2>{t('Bill')}</h2><dl className="sums"><div><dt>{t('Total')}</dt><dd>{rupees(o.total)}</dd></div><div><dt>{t('Paid')}</dt><dd>{rupees(o.paid)}</dd></div><div className="total"><dt>{t('Balance')}</dt><dd>{rupees(o.balance)}</dd></div></dl>
        {pay && <div className="mid"><a className="btn main big" href={pay}>{t('Pay {x} by UPI', { x: rupees(o.balance) })}</a><Qr text={pay} label="UPI QR" /><p>{t('Or scan this in any UPI app')}</p><p className="hint">{t('After paying, show the payment at the shop so it is added to your bill.')}</p></div>}</section>}
      {(call || o.shop.address) && <section className="card mid"><p>{o.shop.address}</p>{call && <a className="btn big" href={`tel:${call}`}>{t('Call the shop')}</a>}</section>}
    </div></main>
  );
}
