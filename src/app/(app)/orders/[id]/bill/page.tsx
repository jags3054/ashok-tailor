'use client';
import { useParams } from 'next/navigation';
import { useOrder } from '@/lib/use-order';
import { BillSheet } from '@/components/bill-sheet';
import { PrintPage } from '@/components/print-page';
import { useShop } from '@/components/shop';
import { Loading, Problem } from '@/components/ui';

export default function Bill() {
  const { id } = useParams<{ id: string }>(); const { data, err, load } = useOrder(id); const { settings } = useShop();
  if (err) return <Problem text={err} retry={load} />;
  if (!data) return <Loading />;
  return <PrintPage back={`/orders/${data.order.id}`} start={settings.bill_paper} title={`Bill ${data.order.bill_no} ${data.order.customer_name}`}><BillSheet order={data.order} items={data.items} settings={settings} /></PrintPage>;
}
