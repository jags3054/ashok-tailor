'use client';
import { t } from '@/lib/lang';
import { useState } from 'react';
import { errorText, supabase } from '@/lib/supabase';
import type { Customer } from '@/lib/types';
import { Field, Modal } from './ui';

export function CustomerForm({ customer, start, onSaved, onClose }: { customer?: Customer; start?: string; onSaved: (c: Customer) => void; onClose: () => void }) {
  const isPhone = start ? /^[\d\s+]+$/.test(start) : false;
  const [f, setF] = useState({ name: customer?.name ?? (isPhone ? '' : start ?? ''), phone: customer?.phone ?? (isPhone ? start! : ''), address: customer?.address ?? '', note: customer?.note ?? '' });
  const [err, setErr] = useState('');
  const [same, setSame] = useState<Customer | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => { setF({ ...f, [k]: e.target.value }); setSame(null); };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const row = { name: f.name.trim(), phone: f.phone.replace(/[^\d+]/g, ''), address: f.address.trim(), note: f.note.trim() };
    if (!row.name) return setErr('Write the customer name.');
    if (row.phone && row.phone.replace(/\D/g, '').length < 10) return setErr('The mobile number should have 10 digits.');
    setBusy(true); setErr('');
    try {
      if (row.phone && !same) {
        let q = supabase.from('customers').select('*').eq('phone', row.phone).limit(1);
        if (customer) q = q.neq('id', customer.id);
        const { data, error } = await q;
        if (error) throw error;
        if (data.length) { setSame(data[0] as Customer); return; }
      }
      const { data, error } = customer ? await supabase.from('customers').update(row).eq('id', customer.id).select().single()
        : await supabase.from('customers').insert(row).select().single();
      if (error) throw error;
      onSaved(data as Customer);
    } catch (x) { setErr(errorText(x)); } finally { setBusy(false); }
  }
  return (
    <Modal title={customer ? 'Edit customer' : 'New customer'} onClose={onClose}>
      <form onSubmit={save} className="form">
        <Field label="Name" wide><input value={f.name} onChange={set('name')} autoComplete="off" /></Field>
        <Field label="Mobile (WhatsApp)" wide><input value={f.phone} onChange={set('phone')} inputMode="tel" autoComplete="off" /></Field>
        <Field label="Address" wide><input value={f.address} onChange={set('address')} autoComplete="off" /></Field>
        <Field label="Note" wide><input value={f.note} onChange={set('note')} autoComplete="off" /></Field>
        {err && <p className="err" role="alert">{t(err)}</p>}
        {same && <div className="warn" role="alert">{t('This number already belongs to {x}. If this is a family member on the same phone, save again.', { x: `${same.name} (${same.id})` })}
          {!customer && <p><button type="button" className="btn" onClick={() => onSaved(same)}>{t('Use {x}', { x: same.name })}</button></p>}</div>}
        <div className="actions"><button className="btn main" disabled={busy}>{t(busy ? 'Saving…' : same ? 'Save anyway' : 'Save customer')}</button></div>
      </form>
    </Modal>
  );
}
