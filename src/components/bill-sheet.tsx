import type { Order, OrderItem, Settings } from '@/lib/types';
import { amountInWords, dmy, rupees } from '@/lib/format';
import { gname } from '@/lib/garments';
import { upiUrl } from '@/lib/links';
import { Qr } from './qr';

/** The customer's bill, always in English. The printed bill and the PDF both use this, so they are always the same. */
export function BillSheet({ order: o, items, settings: s }: { order: Order; items: OrderItem[]; settings: Settings }) {
  const gst = Number(o.gst_rate) > 0; const half = Number(o.gst_rate) / 2; const cgst = Math.round(Number(o.gst_amount) * 50) / 100;
  const off = Math.round((Number(o.total) - (Number(o.subtotal) - Number(o.discount) + Number(o.gst_amount))) * 100) / 100;
  const pay = o.cancelled_at ? '' : upiUrl(s, o.bill_no, o.balance);
  // The first version saved this line in Marathi and English together.
  const note = s.bill_note.replace('कपडे घेताना हे बिल सोबत आणावे. ', '');
  const gstin = gst && s.gstin ? `GSTIN: ${s.gstin}` : '';
  return (
    <article className="bill" lang="en">
      {/* Colour banner on A5, A4 and the PDF. The address and phone are part of the picture. To change it, replace public/bill-header.jpg. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <header className="bill-banner"><img src="/bill-header.jpg" width={1592} height={448} alt={`${s.name}, ${s.address}, ${s.phone}`} /></header>
      {/* Plain text on the roll: pictures come out as black patches on a thermal printer. */}
      <header className="bill-text"><p className="shop">{s.name}</p>{s.address && <p>{s.address}</p>}{s.phone && <p>Mobile: <b>{s.phone}</b></p>}</header>
      <p className="bill-title"><b>{gstin ? 'TAX INVOICE' : 'BILL'}</b>{gstin && <span>{gstin}</span>}</p>
      {o.cancelled_at && <p className="void">CANCELLED</p>}
      <div className="bill-info">
        <div><span>Customer</span><b className="cust">{o.customer_name}</b>{o.customer_phone && <p>Mobile: {o.customer_phone}</p>}{o.customer_address && <p>{o.customer_address}</p>}</div>
        <dl><div><dt>Bill no.</dt><dd className="no">{o.bill_no}</dd></div><div><dt>Bill date</dt><dd>{dmy(o.order_date)}</dd></div>
          {o.trial_date && <div><dt>Trial date</dt><dd>{dmy(o.trial_date)}</dd></div>}<div><dt>Delivery date</dt><dd>{dmy(o.delivery_date)}</dd></div></dl>
      </div>
      <table><thead><tr><th>Sr.</th><th>Description</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead>
        <tbody>{items.map((i, n) => <tr key={i.id}><td>{n + 1}</td><td><b>{gname(i.garment, 'en')}</b>{i.description && <small>{i.description}</small>}</td><td>{i.quantity}</td><td>{rupees(i.rate)}</td><td>{rupees(i.amount)}</td></tr>)}
          {/* Blank space keeps a short bill looking like a full bill-book page. */}
          {items.length < 5 && <tr className="blank" aria-hidden="true"><td style={{ height: `${(5 - items.length) * 1.3}em` }} /><td /><td /><td /><td /></tr>}</tbody></table>
      <div className="bill-end">
        <div className="bill-left"><p><span>Amount in words</span><b>{amountInWords(Number(o.total))}</b></p>
          {pay && <div className="bill-qr"><Qr text={pay} label="Pay by UPI" /><p><b>Pay {rupees(o.balance)} by UPI</b><br />Scan in any UPI app</p></div>}</div>
        <dl>
          <div><dt>Amount</dt><dd>{rupees(o.subtotal)}</dd></div>
          {Number(o.discount) > 0 && <div><dt>Discount</dt><dd>-{rupees(o.discount)}</dd></div>}
          {gst && <div><dt>CGST {half}%</dt><dd>{rupees(cgst)}</dd></div>}
          {gst && <div><dt>SGST {half}%</dt><dd>{rupees(Number(o.gst_amount) - cgst)}</dd></div>}
          {off !== 0 && <div><dt>Round off</dt><dd>{rupees(off)}</dd></div>}
          <div className="t"><dt>Total</dt><dd>{rupees(o.total)}</dd></div>
          <div><dt>Paid</dt><dd>{rupees(o.paid)}</dd></div>
          {!o.cancelled_at && <div className="bal"><dt>Balance</dt><dd>{rupees(o.balance)}</dd></div>}
        </dl>
      </div>
      <footer><div>{note && <p>{note}</p>}<p><b>Thank you! Please visit again.</b></p></div><div className="sign"><p>For <b>{s.name}</b></p><p>Authorised signature</p></div></footer>
    </article>
  );
}
