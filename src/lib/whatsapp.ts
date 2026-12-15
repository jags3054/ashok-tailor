import { gname } from './garments';
import { dmy, rupees } from './format';
import { trackUrl } from './links';
import type { Order, Settings } from './types';

export type MessageKind = 'booked' | 'trial' | 'ready' | 'balance';

export function waLink(phone: string, text: string) {
  let p = phone.replace(/\D/g, '').replace(/^0+/, '');
  if (p.length === 10) p = '91' + p;
  return `https://wa.me/${p}?text=${encodeURIComponent(text)}`;
}

export function message(kind: MessageKind, o: Order, s: Settings): string {
  const mr = s.wa_language === 'mr';
  const shop = mr ? s.name_mr || s.name : s.name;
  const items = o.items.map((i) => `${gname(i.garment, mr ? 'mr' : 'en')} x ${i.quantity}`).join(', ');
  const link = trackUrl(o);
  const see = link ? (mr ? `\n\nऑर्डर कुठे पोहोचली ते इथे पहा:\n${link}` : `\n\nSee your order here:\n${link}`) : '';
  const sign = `${see}\n\n${shop}${s.phone ? `\n${s.phone}` : ''}`;
  if (mr) {
    const hi = `नमस्कार ${o.customer_name},\n`;
    if (kind === 'booked') return `${hi}${shop} मध्ये तुमची ऑर्डर नोंदवली आहे.\n\nबिल नं.: ${o.bill_no}\nकपडे: ${items}\nएकूण: ${rupees(o.total)}\nजमा: ${rupees(o.paid)}\nबाकी: ${rupees(o.balance)}${o.trial_date ? `\nट्रायल तारीख: ${dmy(o.trial_date)}` : ''}\nडिलिव्हरी तारीख: ${dmy(o.delivery_date)}\n\nधन्यवाद!${sign}`;
    if (kind === 'trial') return `${hi}तुमचे कपडे ट्रायलसाठी तयार आहेत (बिल नं. ${o.bill_no}). कृपया ट्रायलसाठी दुकानात यावे.${sign}`;
    if (kind === 'ready') return `${hi}तुमचे कपडे तयार आहेत (बिल नं. ${o.bill_no}: ${items}).${o.balance > 0 ? ` बाकी रक्कम: ${rupees(o.balance)}.` : ''} कृपया दुकानातून घेऊन जावे.${sign}`;
    return `${hi}बिल नं. ${o.bill_no} ची ${rupees(o.balance)} रक्कम बाकी आहे. कृपया लवकर भरावी.${sign}`;
  }
  const hi = `Hello ${o.customer_name},\n`;
  if (kind === 'booked') return `${hi}Your order at ${shop} is booked.\n\nBill no: ${o.bill_no}\nItems: ${items}\nTotal: ${rupees(o.total)}\nPaid: ${rupees(o.paid)}\nBalance: ${rupees(o.balance)}${o.trial_date ? `\nTrial: ${dmy(o.trial_date)}` : ''}\nDelivery: ${dmy(o.delivery_date)}\n\nThank you!${sign}`;
  if (kind === 'trial') return `${hi}Your clothes are ready for trial (bill no. ${o.bill_no}). Please visit the shop for the trial.${sign}`;
  if (kind === 'ready') return `${hi}Your clothes are ready (bill no. ${o.bill_no}: ${items}).${o.balance > 0 ? ` Balance: ${rupees(o.balance)}.` : ''} Please collect them from the shop.${sign}`;
  return `${hi}A balance of ${rupees(o.balance)} is due on bill no. ${o.bill_no}. Please pay it soon.${sign}`;
}
