'use client';
import { useParams } from 'next/navigation';
import { useOrder } from '@/lib/use-order';
import { dmy } from '@/lib/format';
import { SETS, gname } from '@/lib/garments';
import { useShop } from '@/components/shop';
import { PrintPage } from '@/components/print-page';
import { MeasureView } from '@/components/measure';
import { Loading, Problem } from '@/components/ui';
import type { Measured } from '@/lib/types';

/** One box per piece of work, in Marathi, without any prices. Cut along the dashed lines. */
export default function Slip() {
  const { id } = useParams<{ id: string }>(); const { data, err, load } = useOrder(id); const { settings: s, karigars } = useShop();
  if (err) return <Problem text={err} retry={load} />;
  if (!data) return <Loading />;
  const { order: o, items } = data;
  const slips = items.flatMap((i) => (i.measurements.length ? i.measurements : [null]).map((m: Measured | null) => ({ i, m })));
  return (
    <PrintPage back={`/orders/${o.id}`} start={s.slip_paper} title={`Slip ${o.bill_no} ${o.customer_name}`}>
      {slips.map(({ i, m }) => { const k = karigars.find((x) => x.id === i.karigar_id); const part = m && SETS[m.set]; const g = gname(i.garment, 'mr');
        return (
          <article className="slip" key={`${i.id}-${m?.set}`} lang="mr">
            <header><h2>{!part ? g : part.mr.startsWith(g) ? part.mr : `${g}: ${part.mr}`}</h2><p>बिल नं. <b>{o.bill_no}</b></p></header>
            <div className="line"><span>नाव: <b>{o.customer_name}</b></span><span>आय डी: <b>{o.customer_id}</b></span><span>संख्या: <b>{i.quantity}</b></span>{o.urgent && <span className="urgent">अर्जंट</span>}</div>
            <div className="line"><span>ऑर्डर: <b>{dmy(o.order_date)}</b></span>{o.trial_date && <span>ट्रायल: <b>{dmy(o.trial_date)}</b></span>}<span>डिलिव्हरी: <b>{dmy(o.delivery_date)}</b></span>{k && <span>कारागीर: <b>{k.name}</b></span>}</div>
            {m && <MeasureView setKey={m.set} sizes={m.sizes} styles={m.styles} mrOnly />}
            {(i.description || i.design_no || i.note || o.note) && <div className="line">{i.description && <span>काम: <b>{i.description}</b></span>}{i.design_no && <span>इमेज नं.: <b>{i.design_no}</b></span>}{(i.note || o.note) && <span>नोट: <b>{[i.note, o.note].filter(Boolean).join(', ')}</b></span>}</div>}
          </article>); })}
    </PrintPage>
  );
}
