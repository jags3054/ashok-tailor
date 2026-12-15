'use client';
import { useState } from 'react';
import { errorText, supabase } from '@/lib/supabase';
import { t } from '@/lib/lang';
import { useShop } from './shop';
import { Field } from './ui';

export function PasswordCard() {
  const { me, toast } = useShop(); const [f, setF] = useState({ old: '', now: '' }); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    if (f.now.length < 8) return setErr('Use at least 8 characters in the password.');
    setBusy(true);
    try {
      const check = await supabase.auth.signInWithPassword({ email: me.email, password: f.old });
      if (check.error) { setErr(/invalid/i.test(check.error.message) ? 'The old password is wrong.' : errorText(check.error)); return; }
      const { error } = await supabase.auth.updateUser({ password: f.now });
      if (error) throw error;
      setF({ old: '', now: '' }); toast('Password changed');
    } catch (x) { setErr(errorText(x)); } finally { setBusy(false); }
  }
  return (
    <form className="card" onSubmit={save}><h2>{t('Login')}</h2><p className="muted">{t('Mobile number')}: <b>{me.email.split('@')[0]}</b></p>
      <div className="form"><Field label="Old password"><input type="password" required autoComplete="current-password" value={f.old} onChange={(e) => setF({ ...f, old: e.target.value })} /></Field>
        <Field label="New password"><input type="password" required autoComplete="new-password" value={f.now} onChange={(e) => setF({ ...f, now: e.target.value })} /></Field>
        {err && <p className="err" role="alert">{t(err)}</p>}</div>
      <div className="actions"><button className="btn main" disabled={busy}>{t('Change password')}</button></div></form>
  );
}
