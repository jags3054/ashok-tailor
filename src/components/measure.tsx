'use client';
import { L, t } from '@/lib/lang';
import { MR } from '@/lib/marathi';
import { SETS, looksWrong, tidySize } from '@/lib/garments';
import type { Values } from '@/lib/types';
import { useShop } from './shop';

/** Enter jumps to the next size box, so a full set can be typed without the mouse. */
export function nextOnEnter(e: React.KeyboardEvent<HTMLElement>) {
  const t = e.target as HTMLElement;
  if (e.key !== 'Enter' || t.tagName !== 'INPUT') return;
  e.preventDefault();
  const all = Array.from(document.querySelectorAll<HTMLElement>('[data-size]'));
  const i = all.indexOf(t);
  if (i >= 0) all[i + 1]?.focus();
}

export function MeasureForm({ setKey, sizes, styles, prev, onSizes, onStyles }: {
  setKey: string; sizes: Values; styles: Values; prev?: Values; onSizes: (v: Values) => void; onStyles: (v: Values) => void;
}) {
  const { options } = useShop();
  const set = SETS[setKey];
  return (
    <div onKeyDown={nextOnEnter}>
      <div className="sizes">
        {set.fields.map((f) => {
          const v = sizes[f.key] ?? '';
          const old = prev?.[f.key];
          return (
            <label key={f.key} className={'size' + (looksWrong(v) ? ' wrong' : old && old !== v ? ' changed' : '')}>
              <span>{L(f)}</span>
              <input data-size value={v} inputMode={f.text ? 'text' : 'decimal'} autoComplete="off" aria-label={`${L(set)} ${L(f)}`}
                onFocus={(e) => e.target.select()} onChange={(e) => onSizes({ ...sizes, [f.key]: e.target.value })}
                onBlur={(e) => { const t = tidySize(e.target.value); if (t !== v) onSizes({ ...sizes, [f.key]: t }); }} />
              <em>{looksWrong(v) ? t('check this') : old && old !== v ? t('was {x}', { x: old }) : ' '}</em>
            </label>
          );
        })}
      </div>
      {set.styles.length > 0 && <div className="styles">
        {set.styles.map((s) => {
          const v = styles[s.key] ?? '';
          const opts = options.filter((o) => o.field === s.key).map((o) => o.label);
          if (v && !opts.includes(v)) opts.push(v);
          return (
            <label key={s.key} className="field"><span className="lab">{L(s)}</span>
              <select value={v} onChange={(e) => onStyles({ ...styles, [s.key]: e.target.value })}>
                <option value="">–</option>{opts.map((o) => <option key={o} value={o}>{t(o)}</option>)}
              </select></label>
          );
        })}
      </div>}
    </div>
  );
}

export function MeasureView({ setKey, sizes, styles, mrOnly }: { setKey: string; sizes: Values; styles: Values; mrOnly?: boolean }) {
  const set = SETS[setKey];
  if (!set) return null;
  // On the karigar's slip a missing size stays visible as a blank box.
  const any = set.fields.some((f) => sizes[f.key]);
  const filled = set.fields.filter((f) => sizes[f.key] || (mrOnly && any));
  const chosen = set.styles.filter((s) => styles?.[s.key]);
  return (
    <div className="mview">
      {filled.length ? <dl className="mgrid">{filled.map((f) => <div key={f.key}><dt><span>{mrOnly ? f.mr : L(f)}</span></dt><dd>{sizes[f.key] || '\u00a0'}</dd></div>)}</dl>
        : <p className="muted">{t('No sizes written')}</p>}
      {chosen.length > 0 && <p className="mstyles">{chosen.map((s) => <span key={s.key}><span>{mrOnly ? s.mr : L(s)}</span>: <b>{mrOnly ? MR[styles[s.key]] ?? styles[s.key] : t(styles[s.key])}</b></span>)}</p>}
    </div>
  );
}
