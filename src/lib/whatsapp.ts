import { gname } from './garments';
import { dmy, rupees } from './format';
import type { Order, Settings } from './types';

export type MessageKind = 'trial' | 'ready' | 'balance';

const full = (phone: string) => { const p = phone.replace(/\D/g, '').replace(/^0+/, ''); return p.length === 10 ? '91' + p : p; };
/** Opens the customer's chat without any text. Works for numbers that are not in the contacts. */
export const waChat = (phone: string, onPhone: boolean) => onPhone ? `https://wa.me/${full(phone)}` : `https://web.whatsapp.com/send?phone=${full(phone)}`;
export function waLink(phone: string, text: string) {
  return `https://wa.me/${full(phone)}?text=${encodeURIComponent(text)}`;
}

export function message(kind: MessageKind, o: Order, s: Settings): string {
  const mr = s.wa_language === 'mr';
  const shop = mr ? s.name_mr || s.name : s.name;
  const items = o.items.map((i) => `${gname(i.garment, mr ? 'mr' : 'en')} x ${i.quantity}`).join(', ');
  const sign = `\n\n${shop}${s.phone ? `\n${s.phone}` : ''}`;
  if (mr) {
    const hi = `नमस्कार ${o.customer_name},\n`;
    if (kind === 'trial') return `${hi}तुमचे कपडे ट्रायलसाठी तयार आहेत (बिल नं. ${o.bill_no}). कृपया ट्रायलसाठी दुकानात यावे.${sign}`;
    if (kind === 'ready') return `${hi}तुमचे कपडे तयार आहेत (बिल नं. ${o.bill_no}: ${items}).${o.balance > 0 ? ` बाकी रक्कम: ${rupees(o.balance)}.` : ''} कृपया दुकानातून घेऊन जावे.${sign}`;
    return `${hi}बिल नं. ${o.bill_no} ची ${rupees(o.balance)} रक्कम बाकी आहे. कृपया लवकर भरावी.${sign}`;
  }
  const hi = `Hello ${o.customer_name},\n`;
  if (kind === 'trial') return `${hi}Your clothes are ready for trial (bill no. ${o.bill_no}). Please visit the shop for the trial.${sign}`;
  if (kind === 'ready') return `${hi}Your clothes are ready (bill no. ${o.bill_no}: ${items}).${o.balance > 0 ? ` Balance: ${rupees(o.balance)}.` : ''} Please collect them from the shop.${sign}`;
  return `${hi}A balance of ${rupees(o.balance)} is due on bill no. ${o.bill_no}. Please pay it soon.${sign}`;
}
