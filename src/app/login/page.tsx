'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { configured, errorText, loginEmail, supabase, tenDigits } from '@/lib/supabase';
import { t, useLang } from '@/lib/lang';
import { Master } from '@/components/art';
import { LangSwitch } from '@/components/lang-switch';
import { Field, Problem } from '@/components/ui';

export default function Login() {
  useLang();
  const router = useRouter();
  // The shop has one login. The form to create it shows only until it exists.
  const [setup, setSetup] = useState<boolean | null>(null);
  const [f, setF] = useState({ mobile: '', password: '', again: '' }); const [show, setShow] = useState(false);
  const [err, setErr] = useState(''); const [down, setDown] = useState(''); const [busy, setBusy] = useState(false);
  const start = useCallback(async () => {
    setDown('');
    if (!configured) { setDown('Supabase is not connected. Fill .env.local as described in README.md and start the app again.'); return; }
    const { data: s } = await supabase.auth.getSession();
    if (s.session) { router.replace('/'); return; }
    const { data, error } = await supabase.rpc('setup_needed');
    if (error) setDown(/setup_needed/.test(error.message) ? 'The database is not ready. Run the SQL file from README.md in Supabase.' : errorText(error)); else setSetup(Boolean(data));
  }, [router]);
  useEffect(() => { start(); }, [start]);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    if (tenDigits(f.mobile).length !== 10) return setErr('The mobile number should have 10 digits.');
    if (setup && f.password.length < 8) return setErr('Use at least 8 characters in the password.');
    if (setup && f.password !== f.again) return setErr('The two passwords are not the same.');
    setBusy(true);
    try {
      const login = { email: loginEmail(f.mobile), password: f.password };
      const { data, error } = setup ? await supabase.auth.signUp({ ...login, options: { data: { name: 'Owner' } } }) : await supabase.auth.signInWithPassword(login);
      if (error) throw error;
      if (!data.session) throw new Error('Email not confirmed');
      router.replace('/');
    } catch (x) { setErr(errorText(x)); } finally { setBusy(false); }
  }
  return (
    <main className="gate">
      <div className="gate-in">
        <div className="gate-brand"><Master className="gate-man" /><p className="gate-name" lang="mr">अशोक टेलर</p><p>Ashok Tailor</p></div>
        <div className="gate-side"><LangSwitch />
          {down ? <div className="gate-box"><Problem text={down} retry={start} /></div> : setup === null ? <p className="empty" role="status">{t('Loading…')}</p> :
            <form className="gate-box form" onSubmit={submit}>
              <h1>{t(setup ? 'Create the shop login' : 'Log in')}</h1>
              {setup && <p className="muted wide">{t('This is done only once. Only this mobile number can open the shop records.')}</p>}
              <Field label="Mobile number" wide><input type="tel" inputMode="numeric" required autoComplete="username" value={f.mobile} onChange={(e) => setF({ ...f, mobile: e.target.value })} /></Field>
              <Field label="Password" wide><input type={show ? 'text' : 'password'} required autoComplete={setup ? 'new-password' : 'current-password'} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
              {setup && <Field label="Password again" wide><input type={show ? 'text' : 'password'} required autoComplete="new-password" value={f.again} onChange={(e) => setF({ ...f, again: e.target.value })} /></Field>}
              <label className="check wide"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> {t('Show password')}</label>
              {err && <p className="err" role="alert">{t(err)}</p>}
              <button className="btn main big" disabled={busy}>{t(busy ? 'Please wait…' : setup ? 'Create login' : 'Log in')}</button>
            </form>}</div>
      </div>
    </main>
  );
}
