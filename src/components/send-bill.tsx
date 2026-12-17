'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { t } from '@/lib/lang';
import { elementToPdf } from '@/lib/pdf';
import { waChat } from '@/lib/whatsapp';
import type { Order, OrderItem } from '@/lib/types';
import { BillSheet } from './bill-sheet';
import { useShop } from './shop';
import { Modal } from './ui';

/**
 * Sends the bill as a PDF file. A website cannot attach a file to a WhatsApp chat by itself, so:
 * on a phone the PDF goes through the phone's share menu; on a PC it is saved and the customer's chat is opened.
 */
export function SendBill({ order, items, onClose }: { order: Order; items: OrderItem[]; onClose: () => void }) {
  const { settings } = useShop(); const bill = useRef<HTMLDivElement>(null);
  const [file, setFile] = useState<File | null>(null); const [err, setErr] = useState(''); const [saved, setSaved] = useState(false);
  // The PDF is made first, because a phone allows sharing only straight after a tap.
  const make = useCallback(async () => {
    setErr('');
    try {
      const name = `Bill ${order.bill_no} ${order.customer_name}`.replace(/[\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim();
      setFile(new File([await elementToPdf(bill.current!)], `${name}.pdf`, { type: 'application/pdf' }));
    } catch { setErr('The bill PDF could not be made. Try again.'); }
  }, [order]);
  useEffect(() => { make(); }, [make]);
  const phone = /android|iphone|ipad|mobile/i.test(navigator.userAgent);
  const canShare = Boolean(file && phone && navigator.canShare?.({ files: [file] }));

  async function share() {
    try { await navigator.share({ files: [file!] }); onClose(); }
    catch (e) { if ((e as Error).name !== 'AbortError') setErr('Sharing did not work on this phone. Use the other button.'); }
  }
  function save(chat: boolean) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(file!); a.download = file!.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    if (chat) window.open(waChat(order.customer_phone, phone), '_blank', 'noopener');
    setSaved(true);
  }
  return (
    <Modal title={t('Send bill {n}', { n: order.bill_no })} onClose={onClose}>
      <div className="stack">
        {err ? <><p className="err" role="alert">{t(err)}</p>{!file && <button className="btn" onClick={make}>{t('Try again')}</button>}</> : !file && <p role="status">{t('Making the bill PDF…')}</p>}
        {file && <p><b>{file.name}</b></p>}
        {canShare && <><button className="btn main big" onClick={share}>{t('Share PDF')}</button><p className="hint">{t('Choose WhatsApp, then choose the customer.')}</p></>}
        {file && order.customer_phone && <><button className={'btn big' + (canShare ? '' : ' main')} onClick={() => save(true)}>{t('Save PDF and open WhatsApp chat')}</button>
          <p className={saved ? 'ok' : 'hint'} role={saved ? 'status' : undefined}>{t(phone ? 'In the chat, tap the attach button, choose Document and pick this file.' : 'In the chat, drag the saved file in from the bottom of Chrome, or use the attach button, then press send.')}</p></>}
        {file && !order.customer_phone && <><button className={'btn big' + (canShare ? '' : ' main')} onClick={() => save(false)}>{t('Save PDF')}</button><p className="hint">{t('This customer has no mobile number saved.')}</p></>}
      </div>
      <div className="offpage" aria-hidden="true"><div className="sheet pA5 forpdf" ref={bill}><BillSheet order={order} items={items} settings={settings} /></div></div>
    </Modal>
  );
}
