'use client';
import { useParams } from 'next/navigation';
import { useOrder } from '@/lib/use-order';
import { dmy, rupees } from '@/lib/format';
import { gname } from '@/lib/garments';
import { useShop } from '@/components/shop';
import { GarmentIcon } from '@/components/art';
import { Qr } from '@/components/qr';
import { trackUrl, upiUrl } from '@/lib/links';
import { PrintPage } from '@/components/print-page';
import { Loading, Problem } from '@/components/ui';

export default function Bill() {
  const { id } = useParams<{ id: string }>(); const { data, err, load } = useOrder(id); const { settings: s } = useShop();
  if (err) return <Problem text={err} retry={load} />;
  if (!data) return <Loading />;
  const { order: o, items } = data; const gst = Number(o.gst_rate) > 0; const off = Number(o.total) - (Number(o.subtotal) - Number(o.discount) + Number(o.gst_amount));
  const link = trackUrl(o); const pay = upiUrl(s, o.bill_no, o.balance);
  return (
    <PrintPage back={`/orders/${o.id}`} start={s.bill_paper} title={`Bill ${o.bill_no} ${o.customer_name}`}>
      <article className="bill">
        {/* Colour banner on A5 and A4. It already has the address and phone printed in it. To change it, replace public/bill-header.jpg. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <header className="bill-banner"><img src="/bill-header.jpg" width={1274} height={360} alt={`${s.name}, ${s.address}, ${s.phone}`} />{gst && s.gstin && <p>GSTIN: {s.gstin}</p>}</header>
        {/* Plain text on the roll: photos come out as black patches on a thermal printer. */}
        <header className="bill-text"><p className="shop" lang="mr">{s.name_mr || s.name}</p>{s.name_mr && <p className="shop-en">{s.name}</p>}
          {s.address && <p>{s.address}</p>}{s.phone && <p>मो. <b>{s.phone}</b></p>}{gst && s.gstin && <p>GSTIN: {s.gstin}</p>}</header>
        <div className="bill-tape" aria-hidden="true" />
        {o.cancelled_at && <p className="void">CANCELLED / रद्द</p>}
        <div className="meta"><div><span>बिल नं. / Bill no.</span><b>{o.bill_no}</b></div><div><span>तारीख / Date</span><b>{dmy(o.order_date)}</b></div>
          <div className="name"><span>नाव / Name</span><b>{o.customer_name}</b>{o.customer_phone && <em>{o.customer_phone}</em>}</div></div>
        <table><thead><tr><th>तपशील / Item</th><th>नग / Qty</th><th>दर / Rate</th><th>रक्कम / Amount</th></tr></thead>
          <tbody>{items.map((i) => <tr key={i.id}><td><span className="bill-item"><GarmentIcon name={i.garment} /><span><b>{gname(i.garment, 'mr')}</b> {gname(i.garment, 'en')}{i.description && <small>{i.description}</small>}</span></span></td><td>{i.quantity}</td><td>{rupees(i.rate)}</td><td>{rupees(i.amount)}</td></tr>)}</tbody></table>
        <dl>
          {(Number(o.discount) > 0 || gst) && <div><dt>रक्कम / Amount</dt><dd>{rupees(o.subtotal)}</dd></div>}
          {Number(o.discount) > 0 && <div><dt>सूट / Discount</dt><dd>-{rupees(o.discount)}</dd></div>}
          {gst && <div><dt>CGST {Number(o.gst_rate) / 2}% + SGST {Number(o.gst_rate) / 2}%</dt><dd>{rupees(o.gst_amount)}</dd></div>}
          {Math.abs(off) > 0.004 && <div><dt>Round off</dt><dd>{rupees(Math.round(off * 100) / 100)}</dd></div>}
          <div className="t"><dt>एकूण / Total</dt><dd>{rupees(o.total)}</dd></div>
          <div><dt>जमा / Paid</dt><dd>{rupees(o.paid)}</dd></div>
          {!o.cancelled_at && <div className="t bal"><dt>बाकी / Balance</dt><dd>{rupees(o.balance)}</dd></div>}
        </dl>
        <div className="dates">{o.trial_date && <div><span>ट्रायल / Trial</span><b>{dmy(o.trial_date)}</b></div>}<div><span>डिलिव्हरी / Delivery</span><b>{dmy(o.delivery_date)}</b></div></div>
        {!o.cancelled_at && (link || pay) && <div className="bill-qr">
          {link && <div><Qr text={link} label="Track order" /><p><b>तुमची ऑर्डर पहा</b><br />Scan to track your order</p></div>}
          {pay && <div><Qr text={pay} label="Pay by UPI" /><p><b>UPI ने भरा: {rupees(o.balance)}</b><br />Scan in any UPI app</p></div>}</div>}
        <footer><p className="thanks">धन्यवाद! पुन्हा भेट द्या</p>{s.bill_note && <p>{s.bill_note}</p>}<p className="sign">सही / Signature</p></footer>
      </article>
    </PrintPage>
  );
}
