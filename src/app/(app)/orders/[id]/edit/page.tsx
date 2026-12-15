'use client';
import { t, useLang } from '@/lib/lang';
import { useParams } from 'next/navigation';
import { OrderEditor } from '@/components/order-editor';
import { Loading, Problem } from '@/components/ui';
import { useOrder } from '@/lib/use-order';

export default function EditOrder() {
  useLang();
  const { id } = useParams<{ id: string }>(); const { data, err, load } = useOrder(id);
  if (err) return <Problem text={err} retry={load} />;
  if (!data) return <Loading />;
  const o = data.order;
  if (o.cancelled_at) return <Problem text="This order is cancelled, so it cannot be changed." />;
  return <><header className="head"><h1>{t('Change bill {n}', { n: o.bill_no })}</h1></header>
    <OrderEditor order={o} items={data.items} customer={{ id: o.customer_id, name: o.customer_name, phone: o.customer_phone, address: o.customer_address, note: '', created_at: '' }} /></>;
}
