'use client';
import { setLang, useLang } from '@/lib/lang';
export function LangSwitch() {
  const lang = useLang();
  return <div className="lang" role="group" aria-label="भाषा / Language"><button type="button" lang="mr" aria-pressed={lang === 'mr'} onClick={() => setLang('mr')}>मराठी</button><button type="button" lang="en" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>English</button></div>;
}
