'use client';
import { useSyncExternalStore } from 'react';
import { MR } from './marathi';

export type Lang = 'en' | 'mr';
let lang: Lang = 'en';
const listeners = new Set<() => void>();
let loaded = false;

export const getLang = () => lang;
export function setLang(l: Lang) {
  lang = l;
  try { localStorage.setItem('lang', l); } catch { /* private window: the choice lasts until the page closes */ }
  document.documentElement.lang = l;
  listeners.forEach((f) => f());
}
function subscribe(f: () => void) {
  listeners.add(f);
  if (!loaded) {
    loaded = true;
    try { if (localStorage.getItem('lang') === 'mr') setLang('mr'); } catch { /* stay in English */ }
  }
  return () => { listeners.delete(f); };
}
/** Pages call this so they redraw when the language changes. Typed data is kept. */
export const useLang = (): Lang => useSyncExternalStore(subscribe, getLang, () => 'en');

/** The English text is the key. Text without a Marathi version shows in English. */
export function t(en: string, vars?: Record<string, string | number>): string {
  const s = lang === 'mr' ? MR[en] ?? en : en;
  return vars ? s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? '')) : s;
}
export const L = (x: { en: string; mr: string }) => x[lang];
