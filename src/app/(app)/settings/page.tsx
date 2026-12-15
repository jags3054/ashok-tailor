'use client';
import { L, t, useLang } from '@/lib/lang';
import { useState } from 'react';
import { errorText, supabase } from '@/lib/supabase';
import { GARMENTS, STYLES } from '@/lib/garments';
import { BackupCard } from '@/components/backup-card';
import { PasswordCard } from '@/components/password-card';
import { validUpi } from '@/lib/links';
import { useShop } from '@/components/shop';
import { Field, Problem, Two } from '@/components/ui';
import type { Settings } from '@/lib/types';

export default function SettingsPage() {
  useLang();
  const shop = useShop(); const { owner, toast, reload } = shop;
  const [s, setS] = useState<Settings>(shop.settings); const [rates, setRates] = useState<Record<string, string>>(() => Object.fromEntries(Object.keys(GARMENTS).map((g) => [g, String(shop.rates[g] ?? 0)])));
  const [kar, setKar] = useState({ name: '', phone: '' }); const [add, setAdd] = useState<Record<string, string>>({}); const [busy, setBusy] = useState(false);
  if (!owner) return <Problem text="Only the owner can open settings." />;
  async function run(work: () => PromiseLike<{ error: unknown }>, ok: string) {
    setBusy(true); const { error } = await work(); setBusy(false);
    if (error) { toast(errorText(error), true); return false; } toast(ok); await reload(); return true;
  }
  const put = <K extends keyof Settings>(k: K, v: Settings[K]) => setS({ ...s, [k]: v });
  function saveShop(e: React.FormEvent) {
    e.preventDefault();
    if (!s.name.trim()) return toast('Write the shop name.', true);
    if (s.upi_id.trim() && !validUpi(s.upi_id.trim())) return toast('Check the UPI ID. It looks like name@bank.', true);
    run(() => supabase.from('shop_settings').update({ name: s.name.trim(), name_mr: s.name_mr.trim(), address: s.address.trim(), phone: s.phone.trim(), bill_note: s.bill_note.trim(), upi_id: s.upi_id.trim(), gst_enabled: s.gst_enabled, gst_rate: Number(s.gst_rate) || 0, gstin: s.gstin.trim().toUpperCase(),
      default_days: Number(s.default_days) || 0, wa_language: s.wa_language, bill_paper: s.bill_paper, slip_paper: s.slip_paper,
      ...(Number(s.next_bill_no) !== shop.settings.next_bill_no ? { next_bill_no: Number(s.next_bill_no) || 1 } : {}) }).eq('id', 1), 'Shop details saved');
  }
  async function saveRates(e: React.FormEvent) {
    e.preventDefault();
    run(async () => { for (const g of Object.keys(GARMENTS)) if ((Number(rates[g]) || 0) !== (shop.rates[g] ?? 0)) { const r = await supabase.from('garment_rates').update({ rate: Number(rates[g]) || 0 }).eq('garment', g); if (r.error) return r; } return { error: null }; }, 'Rates saved');
  }
  return (
    <>
      <header className="head"><h1>{t('Settings')}</h1></header>
      <div className="two even">
        <form className="card" onSubmit={saveShop}><h2>{t('Shop and bill')}</h2><div className="form">
          <Field label="Shop name"><input value={s.name} onChange={(e) => put('name', e.target.value)} /></Field><Field label="Shop name in Marathi"><input lang="mr" value={s.name_mr} onChange={(e) => put('name_mr', e.target.value)} /></Field>
          <Field label="Address" wide><input value={s.address} onChange={(e) => put('address', e.target.value)} /></Field>
          <Field label="Mobile"><input value={s.phone} onChange={(e) => put('phone', e.target.value)} /></Field><Field label="Usual delivery after (days)"><input inputMode="numeric" value={s.default_days} onChange={(e) => put('default_days', e.target.value.replace(/\D/g, '') as unknown as number)} /></Field>
          <Field label="Bill paper"><select value={s.bill_paper} onChange={(e) => put('bill_paper', e.target.value as Settings['bill_paper'])}><option>A5</option><option>A4</option><option value="80mm">{t('80mm roll')}</option></select></Field>
          <Field label="Karigar slip paper"><select value={s.slip_paper} onChange={(e) => put('slip_paper', e.target.value as Settings['slip_paper'])}><option>A4</option><option>A5</option><option value="80mm">{t('80mm roll')}</option></select></Field>
          <Field label="WhatsApp messages"><select value={s.wa_language} onChange={(e) => put('wa_language', e.target.value as 'mr' | 'en')}><option value="mr">मराठी</option><option value="en">English</option></select></Field>
          <Field label="Next bill number"><input inputMode="numeric" value={s.next_bill_no} onChange={(e) => put('next_bill_no', e.target.value.replace(/\D/g, '') as unknown as number)} /></Field>
          <Field label="UPI ID" wide hint={t('Puts a payment QR with the balance on every bill, for example name@bank.')}><input autoCapitalize="none" value={s.upi_id} onChange={(e) => put('upi_id', e.target.value)} /></Field>
          <Field label="Line at the bottom of the bill" wide><input value={s.bill_note} onChange={(e) => put('bill_note', e.target.value)} /></Field>
          <label className="check wide"><input type="checkbox" checked={s.gst_enabled} onChange={(e) => put('gst_enabled', e.target.checked)} />{' '}{t('Add GST to new bills')}</label>
          {s.gst_enabled && <><Field label="GST %"><input inputMode="decimal" value={s.gst_rate} onChange={(e) => put('gst_rate', e.target.value.replace(/[^\d.]/g, '') as unknown as number)} /></Field><Field label="GSTIN"><input value={s.gstin} onChange={(e) => put('gstin', e.target.value)} /></Field><p className="hint wide">{t('Added on top of the rates. Check the correct rate with your accountant.')}</p></>}
        </div><div className="actions"><button className="btn main" disabled={busy}>{t('Save shop details')}</button></div></form>
        <div>
          <form className="card" onSubmit={saveRates}><h2>{t('Stitching rates')}</h2><div className="form">{Object.entries(GARMENTS).filter(([g]) => g !== 'other').map(([g, x]) => <Field key={g} label={<Two en={x.en} mr={x.mr} />}><input inputMode="decimal" value={rates[g]} onFocus={(e) => e.target.select()} onChange={(e) => setRates({ ...rates, [g]: e.target.value.replace(/[^\d.]/g, '') })} /></Field>)}</div>
            <div className="actions"><button className="btn main" disabled={busy}>{t('Save rates')}</button></div></form>
          <BackupCard />
          <PasswordCard />
          <section className="card"><h2>{t('Karigars')}</h2><ul className="list">{shop.karigars.map((k) => <li key={k.id}><div><b>{k.name}</b><small>{k.phone}</small></div>{!k.active && <span className="tag">{t('Left')}</span>}<button className="link" disabled={busy} onClick={() => run(() => supabase.from('karigars').update({ active: !k.active }).eq('id', k.id), 'Saved')}>{t(k.active ? 'Mark as left' : 'Working again')}</button></li>)}</ul>
            <form className="adder" onSubmit={async (e) => { e.preventDefault(); if (kar.name.trim() && await run(() => supabase.from('karigars').insert({ name: kar.name.trim(), phone: kar.phone.trim() }), 'Karigar added')) setKar({ name: '', phone: '' }); }}>
              <input aria-label={t('Karigar name')} placeholder={t('Name')} value={kar.name} onChange={(e) => setKar({ ...kar, name: e.target.value })} /><input aria-label={t('Karigar mobile')} placeholder={t('Mobile')} inputMode="tel" value={kar.phone} onChange={(e) => setKar({ ...kar, phone: e.target.value })} /><button className="btn" disabled={busy}>{t('Add')}</button></form></section>
        </div>
      </div>
      <section className="card"><h2>{t('Style choices')}</h2><p className="muted">{t('These are the choices in the order form. Old orders keep their style even if you remove it here.')}</p>
        <div className="options">{Object.values(STYLES).map((f) => <div key={f.key}><h3><Two en={f.en} mr={f.mr} /></h3><div className="chips">{shop.options.filter((o) => o.field === f.key).map((o) => <span className="chip" key={o.id}>{t(o.label)}<button aria-label={`${t('Remove')} ${o.label}`} disabled={busy} onClick={() => run(() => supabase.from('style_options').delete().eq('id', o.id), 'Removed')}>×</button></span>)}</div>
          <form className="adder" onSubmit={async (e) => { e.preventDefault(); const v = (add[f.key] ?? '').trim(); if (v && await run(() => supabase.from('style_options').insert({ field: f.key, label: v }), 'Added')) setAdd({ ...add, [f.key]: '' }); }}><input aria-label={`${t('New choice')}: ${L(f)}`} placeholder={t('New choice')} value={add[f.key] ?? ''} onChange={(e) => setAdd({ ...add, [f.key]: e.target.value })} /><button className="btn small" disabled={busy}>{t('Add')}</button></form></div>)}</div></section>
    </>
  );
}
