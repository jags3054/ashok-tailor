import { getLang } from './lang';
import type { Stage, Values } from './types';

export type Field = { key: string; en: string; mr: string; text?: boolean };
export type Style = { key: string; en: string; mr: string };
export type MeasureSet = { en: string; mr: string; fields: Field[]; styles: Style[]; from?: string };

const f = (key: string, en: string, mr: string, text?: boolean): Field => ({ key, en, mr, text });
const upper = [f('length', 'Length', 'लांबी'), f('chest', 'Chest', 'छाती'), f('stomach', 'Stomach', 'पोट'), f('seat', 'Seat', 'सीट'),
  f('shoulder', 'Shoulder', 'शोल्डर'), f('sleeve', 'Sleeve', 'अस्तिन लांबी', true), f('cuff', 'Cuff', 'कफ'), f('neck', 'Neck', 'गळा')];
const lower = [f('length', 'Length', 'लांबी'), f('waist', 'Waist', 'कंबर'), f('seat', 'Seat', 'सीट'), f('thigh', 'Thigh', 'मांडी'),
  f('knee', 'Knee', 'गुडघा'), f('calf', 'Calf', 'पिंडरी'), f('bottom', 'Bottom', 'बॉटम'), f('ring', 'Ring', 'रिंग'), f('kistak', 'Kistak', 'किस्तक')];

export const STYLES: Record<string, Style> = {
  shirt_type: { key: 'shirt_type', en: 'Shirt style', mr: 'शर्ट स्टाइल' },
  pant_type: { key: 'pant_type', en: 'Pant style', mr: 'पँट स्टाइल' },
  cuff_style: { key: 'cuff_style', en: 'Cuff style', mr: 'कफ स्टाइल' },
  collar_style: { key: 'collar_style', en: 'Collar style', mr: 'कॉलर स्टाइल' },
  front_patti: { key: 'front_patti', en: 'Front patti', mr: 'फ्रंट पट्टी' },
  fitting: { key: 'fitting', en: 'Fitting', mr: 'फिटिंग' },
  position: { key: 'position', en: 'Position', mr: 'पोझिशन' },
  back_pocket: { key: 'back_pocket', en: 'Back pocket', mr: 'बॅक पॉकेट' },
  hook_button: { key: 'hook_button', en: 'Hook / button', mr: 'हुक / बटन' },
  blazer_cut: { key: 'blazer_cut', en: 'Blazer cut', mr: 'ब्लेझर कट' },
  safari_cut: { key: 'safari_cut', en: 'Safari cut', mr: 'सफारी कट' },
};
const st = (...keys: string[]) => keys.map((k) => STYLES[k]);

/** `from`: when a customer has no sizes for this set yet, start from this one. Length is never copied, it differs by garment. */
export const SETS: Record<string, MeasureSet> = {
  shirt: { en: 'Shirt', mr: 'शर्ट', fields: [...upper, f('pocket', 'Pocket', 'खिसा'), f('half', 'Half', 'हाफ')], styles: st('shirt_type', 'cuff_style', 'collar_style', 'front_patti', 'fitting') },
  pant: { en: 'Pant', mr: 'पँट', fields: lower, styles: st('pant_type', 'position', 'back_pocket', 'hook_button') },
  blazer: { en: 'Blazer', mr: 'ब्लेझर', fields: [...upper, f('back', 'Back', 'बॅक'), f('kata', 'Kata', 'काटा')], styles: st('blazer_cut') },
  vjacket: { en: 'V-Jacket', mr: 'व्ही-जॅकेट', fields: ['length', 'shoulder', 'chest', 'stomach', 'seat', 'neck'].map((k) => upper.find((x) => x.key === k)!), styles: [] },
  sherwani_top: { en: 'Sherwani', mr: 'शेरवानी', fields: upper, styles: st('cuff_style', 'collar_style', 'front_patti'), from: 'shirt' },
  sherwani_pant: { en: 'Sherwani pant', mr: 'शेरवानी पँट', fields: lower, styles: st('pant_type', 'back_pocket', 'hook_button'), from: 'pant' },
  safari_top: { en: 'Safari shirt', mr: 'सफारी शर्ट', fields: upper, styles: st('safari_cut', 'cuff_style', 'collar_style', 'front_patti'), from: 'shirt' },
  safari_pant: { en: 'Safari pant', mr: 'सफारी पँट', fields: lower, styles: st('pant_type', 'back_pocket', 'hook_button'), from: 'pant' },
};

export const GARMENTS: Record<string, { en: string; mr: string; sets: string[] }> = {
  shirt: { en: 'Shirt', mr: 'शर्ट', sets: ['shirt'] },
  pant: { en: 'Pant', mr: 'पँट', sets: ['pant'] },
  two_piece: { en: '2-Piece', mr: '२ पीस', sets: ['shirt', 'pant', 'blazer'] },
  three_piece: { en: '3-Piece', mr: '३ पीस', sets: ['shirt', 'pant', 'blazer', 'vjacket'] },
  sherwani: { en: 'Sherwani', mr: 'शेरवानी', sets: ['sherwani_top', 'sherwani_pant'] },
  safari: { en: 'Safari', mr: 'सफारी', sets: ['safari_top', 'safari_pant'] },
  blazer: { en: 'Blazer', mr: 'ब्लेझर', sets: ['blazer'] },
  vjacket: { en: 'V-Jacket', mr: 'व्ही-जॅकेट', sets: ['vjacket'] },
  other: { en: 'Alteration / other', mr: 'दुरुस्ती / इतर', sets: [] },
};
export const gname = (g: string, lang: 'en' | 'mr' = getLang()) => GARMENTS[g]?.[lang] ?? g;

export const STAGES: { key: Stage; en: string; mr: string }[] = [
  { key: 'cutting', en: 'Cutting', mr: 'कटिंग' }, { key: 'stitching', en: 'Stitching', mr: 'शिलाई' },
  { key: 'trial', en: 'Trial', mr: 'ट्रायल' }, { key: 'ready', en: 'Ready', mr: 'तयार' }, { key: 'delivered', en: 'Delivered', mr: 'दिले' },
];

const EIGHTHS: Record<string, string> = { '125': '1/8', '25': '1/4', '375': '3/8', '5': '1/2', '625': '5/8', '75': '3/4', '875': '7/8' };
const SYMBOLS: Record<string, string> = { '½': '1/2', '¼': '1/4', '¾': '3/4', '⅛': '1/8', '⅜': '3/8', '⅝': '5/8', '⅞': '7/8' };
/** 25.5 becomes 25 1/2, so phones without a "/" key still work. */
export function tidySize(v: string): string {
  let s = v.trim().replace(/\s+/g, ' ').replace(/(\d*)\s*([½¼¾⅛⅜⅝⅞])/g, (_, n, c) => `${n ? n + ' ' : ''}${SYMBOLS[c]}`);
  s = s.replace(/(\d*)\.(\d+)/g, (all, n, d) => {
    const key = d.replace(/0+$/, '');
    if (!key) return n || '0';
    const frac = EIGHTHS[key];
    return frac ? (n && n !== '0' ? `${n} ${frac}` : frac) : all;
  });
  return s.replace(/\s*[xX×*]\s*/g, ' x ').trim();
}
const ONE = '(\\d+( \\d+/\\d+)?|\\d+/\\d+|\\d*\\.\\d+)';
const SIZE = new RegExp(`^${ONE}( x ${ONE})*$`);
/** "25 1/2" is a size; "25 x" or "abc" is probably a typing mistake. */
export const looksWrong = (v: string) => v.trim() !== '' && !SIZE.test(tidySize(v));
export const clean = (v: Values): Values => Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x.trim()]).filter(([, x]) => x !== ''));
