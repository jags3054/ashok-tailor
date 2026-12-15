'use client';
import { Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { configured, errorText, supabase } from '@/lib/supabase';
import { ShopContext, type Shop } from '@/components/shop';
import { Loading, Problem } from '@/components/ui';
import { L, t, useLang } from '@/lib/lang';
import { Master, NavIcon } from '@/components/art';
import { LangSwitch } from '@/components/lang-switch';
import type { Profile } from '@/lib/types';

const NAV = [
  { href: '/', en: 'Home', mr: 'मुख्य पान' }, { href: '/orders/new', en: 'New order', mr: 'नवीन ऑर्डर' },
  { href: '/orders', en: 'Orders & delivery', mr: 'ऑर्डर आणि डिलिव्हरी' }, { href: '/work', en: 'Work', mr: 'काम' },
  { href: '/customers', en: 'Customers', mr: 'ग्राहक' }, { href: '/reports', en: 'Reports', mr: 'रिपोर्ट', owner: true },
  { href: '/settings', en: 'Settings', mr: 'सेटिंग', owner: true },
];

export default function AppLayout({ children }: { children: ReactNode }) {
  const lang = useLang(); const router = useRouter(); const path = usePathname();
  const [data, setData] = useState<Omit<Shop, 'reload' | 'toast'> | null>(null);
  const [err, setErr] = useState('');
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const toast = useCallback((text: string, bad?: boolean) => {
    setNote({ text: t(text), bad }); clearTimeout(timer.current); timer.current = setTimeout(() => setNote(null), bad ? 7000 : 3000);
  }, []);
  const reload = useCallback(async () => {
    if (!configured) { router.replace('/login'); return; }
    try {
      const { data: s } = await supabase.auth.getSession();
      if (!s.session) { router.replace('/login'); return; }
      const me = await supabase.from('profiles').select('*').eq('id', s.session.user.id).maybeSingle();
      if (me.error) throw me.error;
      if (!me.data) { await supabase.auth.signOut(); router.replace('/login'); return; }
      const profile = me.data as Profile;
      if (!profile.active) { await supabase.auth.signOut(); router.replace('/login'); return; }
      const [set, rates, options, karigars] = await Promise.all([
        supabase.from('shop_settings').select('*').eq('id', 1).single(), supabase.from('garment_rates').select('*'),
        supabase.from('style_options').select('*').order('id'), supabase.from('karigars').select('*').order('name')]);
      for (const r of [set, rates, options, karigars]) if (r.error) throw r.error;
      setErr('');
      setData({ me: profile, owner: profile.role === 'owner', settings: set.data, options: options.data!, karigars: karigars.data!,
        rates: Object.fromEntries(rates.data!.map((r) => [r.garment, Number(r.rate)])) });
    } catch (x) { setErr(errorText(x)); }
  }, [router]);
  useEffect(() => {
    reload();
    const { data: sub } = supabase.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_OUT') { setData(null); router.replace('/login'); } });
    return () => sub.subscription.unsubscribe();
  }, [reload, router]);

  const out = () => supabase.auth.signOut({ scope: 'local' });
  if (!data) return <main className="gate">{err ? <div className="gate-box"><Problem text={err} retry={reload} /></div> : <Loading />}</main>;

  const nav = NAV.filter((n) => !n.owner || data.owner);
  const active = (h: string) => h === '/' ? path === '/' : h === '/orders' ? path.startsWith('/orders') && path !== '/orders/new' : path.startsWith(h);
  return (
    <ShopContext.Provider value={{ ...data, reload, toast }}>
      <div className="shell">
        <aside className="side">
          <Link href="/" className="brand"><Master className="brand-man" /><span>{lang === 'mr' ? data.settings.name_mr || data.settings.name : data.settings.name}</span></Link>
          <nav aria-label={t('Main')}>{nav.map((n) => <Link key={n.href} href={n.href} aria-current={active(n.href) ? 'page' : undefined}><NavIcon href={n.href} />{L(n)}</Link>)}</nav>
          <div className="me"><LangSwitch /><button className="link" onClick={out}>{t('Log out')}</button></div>
        </aside>
        <main className="page"><Suspense fallback={<Loading />}>{children}</Suspense></main>
      </div>
      {note && <div className={'toast' + (note.bad ? ' bad' : '')} role="status">{note.text}</div>}
    </ShopContext.Provider>
  );
}
