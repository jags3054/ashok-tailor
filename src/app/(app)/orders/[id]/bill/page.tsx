'use client';
import { useParams } from 'next/navigation';
import { useOrder } from '@/lib/use-order';
import { dmy, rupees } from '@/lib/format';
import { gname } from '@/lib/garments';
import { useShop } from '@/components/shop';
import { GarmentIcon } from '@/components/art';
import { Qr } from '@/components/qr';
import { upiUrl } from '@/lib/links';
import { PrintPage } from '@/components/print-page';
import { Loading, Problem } from '@/components/ui';

export default function Bill() {
  const { id } = useParams<{ id: string }>(); const { data, err, load } = useOrder(id); const { settings: s } = useShop();
  if (err) return <Problem text={err} retry={load} />;
  if (!data) return <Loading />;
  const { order: o, items } = data; const gst = Number(o.gst_rate) > 0; const off = Number(o.total) - (Number(o.subtotal) - Number(o.discount) + Number(o.gst_amount));
  // The first version saved this line in Marathi and English together.
  const note = s.bill_note.replace('कपडे घेताना हे बिल सोबत आणावे. ', '');
  const pay = upiUrl(s, o.bill_no, o.balance);
  return (
    <PrintPage back={`/orders/${o.id}`} start={s.bill_paper} title={`Bill ${o.bill_no} ${o.customer_name}`}>
      <article className="bill">
        {/* Colour banner on A5 and A4. It already has the address and phone printed in it. To change it, replace public/bill-header.jpg. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <header className="bill-banner"><img src="/bill-header.jpg" width={1592} height={448} alt={`${s.name}, ${s.address}, ${s.phone}`} />{gst && s.gstin && <p>GSTIN: {s.gstin}</p>}</header>
        {/* Plain text on the roll: photos come out as black patches on a thermal printer. */}
        <header className="bill-text"><p className="shop">{s.name}</p>
          {s.address && <p>{s.address}</p>}{s.phone && <p>Mobile: <b>{s.phone}</b></p>}{gst && s.gstin && <p>GSTIN: {s.gstin}</p>}</header>
        <div className="bill-tape" aria-hidden="true" />
        {o.cancelled_at && <p className="void">CANCELLED</p>}
        <div className="meta"><div><span>Bill no.</span><b>{o.bill_no}</b></div><div><span>Date</span><b>{dmy(o.order_date)}</b></div>
          <div className="name"><span>Name</span><b>{o.customer_name}</b>{o.customer_phone && <em>{o.customer_phone}</em>}</div></div>
        <table><thead><tr><th>Item</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead>
          <tbody>{items.map((i) => <tr key={i.id}><td><span className="bill-item"><GarmentIcon name={i.garment} /><span><b>{gname(i.garment, 'en')}</b>{i.description && <small>{i.description}</small>}</span></span></td><td>{i.quantity}</td><td>{rupees(i.rate)}</td><td>{rupees(i.amount)}</td></tr>)}</tbody></table>
        <dl>
          {(Number(o.discount) > 0 || gst) && <div><dt>Amount</dt><dd>{rupees(o.subtotal)}</dd></div>}
          {Number(o.discount) > 0 && <div><dt>Discount</dt><dd>-{rupees(o.discount)}</dd></div>}
          {gst && <div><dt>CGST {Number(o.gst_rate) / 2}% + SGST {Number(o.gst_rate) / 2}%</dt><dd>{rupees(o.gst_amount)}</dd></div>}
          {Math.abs(off) > 0.004 && <div><dt>Round off</dt><dd>{rupees(Math.round(off * 100) / 100)}</dd></div>}
          <div className="t"><dt>Total</dt><dd>{rupees(o.total)}</dd></div>
          <div><dt>Paid</dt><dd>{rupees(o.paid)}</dd></div>
          {!o.cancelled_at && <div className="t bal"><dt>Balance</dt><dd>{rupees(o.balance)}</dd></div>}
        </dl>
        <div className="dates">{o.trial_date && <div><span>Trial</span><b>{dmy(o.trial_date)}</b></div>}<div><span>Delivery</span><b>{dmy(o.delivery_date)}</b></div></div>
        {!o.cancelled_at && pay && <div className="bill-qr">
          {pay && <div><Qr text={pay} label="Pay by UPI" /><p><b>Pay by UPI: {rupees(o.balance)}</b><br />Scan in any UPI app</p></div>}</div>}
        <footer><p className="thanks">Thank you! Please visit again</p>{note && <p>{note}</p>}<p className="sign">Signature</p></footer>
      </article>
    </PrintPage>
  );
}
