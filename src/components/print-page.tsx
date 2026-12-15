'use client';
import { t, useLang } from '@/lib/lang';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import type { Paper } from '@/lib/types';

/** Shows the paper on screen, and tells the printer the right paper size. */
export function PrintPage({ back, start, title, children }: { back: string; start: Paper; title: string; children: ReactNode }) {
  useLang();
  const [paper, setPaper] = useState<Paper>(start); const sheet = useRef<HTMLDivElement>(null); const [mm, setMm] = useState(200);
  useEffect(() => {
    const el = sheet.current; if (!el) return;
    // Roll printers need a page exactly as long as the bill, or they feed blank paper.
    const ro = new ResizeObserver(() => setMm(Math.ceil(el.scrollHeight * 25.4 / 96) + 8)); ro.observe(el);
    return () => ro.disconnect();
  }, [paper]);
  useEffect(() => { const old = document.title; document.title = title; return () => { document.title = old; }; }, [title]);
  const css = paper === '80mm' ? `@page{size:80mm ${mm}mm;margin:0}` : `@page{size:${paper} portrait;margin:${paper === 'A5' ? 8 : 12}mm}`;
  return (
    <>
      <style>{css}</style>
      <div className="print-bar"><Link className="btn" href={back}>{t('Back')}</Link>
        <label>{t('Paper')}{' '}<select value={paper} onChange={(e) => setPaper(e.target.value as Paper)}><option>A5</option><option>A4</option><option value="80mm">{t('80mm roll')}</option></select></label>
        <button className="btn main" onClick={() => window.print()}>{t('Print')}</button></div>
      <div className={`sheet p${paper}`} ref={sheet}>{children}</div>
    </>
  );
}
