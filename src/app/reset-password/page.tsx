'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { errorText, supabase } from '@/lib/supabase';
import { Field } from '@/components/ui';

export default function Reset() {
  const router = useRouter();
  const [p, setP] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (p.length < 8) return setErr('Use at least 8 characters.');
    setBusy(true); setErr('');
    const { error } = await supabase.auth.updateUser({ password: p });
    setBusy(false);
    if (error) setErr(/session/i.test(error.message) ? 'This link has expired. Ask for a new one from the login page.' : errorText(error)); else router.replace('/');
  }
  return (
    <main className="gate"><form className="gate-box form" onSubmit={submit}>
      <h1>New password</h1>
      <Field label="New password" wide><input type="password" value={p} onChange={(e) => setP(e.target.value)} autoComplete="new-password" /></Field>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn main" disabled={busy}>Save password</button>
    </form></main>
  );
}
