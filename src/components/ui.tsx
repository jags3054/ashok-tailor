'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { STAGES } from '@/lib/garments';
import { dmy, rupees, today, daysBetween } from '@/lib/format';
import type { ItemSummary, Order } from '@/lib/types';
import { gname } from '@/lib/garments';
import { L, t } from '@/lib/lang';
import Link from 'next/link';

export function Two({ en, mr }: { en: string; mr: string }) {
  return <span>{L({ en, mr })}</span>;
}

export function Field({ label, children, hint, wide }: { label: ReactNode; children: ReactNode; hint?: ReactNode; wide?: boolean }) {
  return <label className={'field' + (wide ? ' wide' : '')}><span className="lab">{typeof label === 'string' ? t(label) : label}</span>{children}{hint && <span className="hint">{hint}</span>}</label>;
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    (box.current?.querySelector<HTMLElement>('input,select,textarea') ?? box.current)?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') close.current(); };
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('keydown', key); before?.focus?.(); };
  }, []);
  return (
    <div className="veil" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={t(title)} tabIndex={-1} ref={box}>
        <div className="modal-head"><h2>{t(title)}</h2><button type="button" className="x" aria-label={t('Close')} onClick={onClose}>×</button></div>
        {children}
      </div>
    </div>
  );
}

/** The order's progress, drawn as a measuring tape pulled out stage by stage. */
export function Tape({ items, labels }: { items: ItemSummary[]; labels?: boolean }) {
  const pieces = items.reduce((n, i) => n + i.quantity, 0) || 1;
  const done = items.reduce((n, i) => n + i.quantity * (STAGES.findIndex((s) => s.key === i.stage) + 1), 0) / (pieces * STAGES.length);
  const slowest = Math.min(...items.map((i) => STAGES.findIndex((s) => s.key === i.stage)));
  const now = STAGES[Number.isFinite(slowest) ? slowest : 0];
  return (
    <div className={'tape' + (labels ? ' big' : '')} role="img" aria-label={L(now)}>
      <div className="tape-track"><div className="tape-fill" style={{ width: `${done * 100}%` }} /></div>
      {labels ? <div className="tape-labels">{STAGES.map((s, i) => <span key={s.key} className={i <= slowest ? 'on' : ''}>{L(s)}</span>)}</div>
        : <span className="tape-now">{L(now)}</span>}
    </div>
  );
}

export function DueTag({ o }: { o: Pick<Order, 'delivery_date' | 'delivered_on' | 'cancelled_at' | 'urgent'> }) {
  if (o.cancelled_at) return <span className="tag red">{t('Cancelled')}</span>;
  if (o.delivered_on) return <span className="tag green">{t('Delivered')} {dmy(o.delivered_on)}</span>;
  const d = daysBetween(today(), o.delivery_date);
  const when = d < 0 ? d === -1 ? t('1 day late') : t('{n} days late', { n: -d }) : d === 0 ? t('Due today') : d === 1 ? t('Due tomorrow') : t('Due {d}', { d: dmy(o.delivery_date) });
  return <><span className={'tag' + (d < 0 ? ' red' : d === 0 ? ' yellow' : '')}>{when}</span>{o.urgent && <span className="tag red">{t('Urgent')}</span>}</>;
}

export const itemsText = (items: ItemSummary[]) => items.map((i) => `${gname(i.garment)} × ${i.quantity}`).join(', ');

export function OrderRow({ o }: { o: Order }) {
  return (
    <Link href={`/orders/${o.id}`} className="row">
      <span className="billno">{o.bill_no}</span>
      <span className="who"><b>{o.customer_name}</b><small>{itemsText(o.items)}</small></span>
      <span className="when"><DueTag o={o} /></span>
      <Tape items={o.items} />
      <span className="money">{o.cancelled_at ? '–' : o.balance > 0 ? <><b>{rupees(o.balance)}</b><small>{t('balance')}</small></> : <><b>{rupees(o.total)}</b><small>{t('paid')}</small></>}</span>
    </Link>
  );
}

export const Loading = () => <p className="empty" role="status">{t('Loading…')}</p>;
export function Problem({ text, retry }: { text: string; retry?: () => void }) {
  return <div className="problem" role="alert"><p>{t(text)}</p>{retry && <button type="button" className="btn" onClick={retry}>{t('Try again')}</button>}</div>;
}
