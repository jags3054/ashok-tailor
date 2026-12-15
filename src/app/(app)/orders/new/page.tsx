'use client';
import { t, useLang } from '@/lib/lang';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { OrderEditor } from '@/components/order-editor';
import { Loading } from '@/components/ui';
import type { Customer } from '@/lib/types';

export default function NewOrder() {
  useLang();
  const id = useSearchParams().get('customer');
  const [c, setC] = useState<Customer | null | undefined>(id ? undefined : null);
  useEffect(() => { if (id) supabase.from('customers').select('*').eq('id', id).maybeSingle().then(({ data }) => setC((data as Customer) ?? null)); }, [id]);
  return <><header className="head"><h1>{t('New order')}</h1></header>{c === undefined ? <Loading /> : <OrderEditor customer={c ?? undefined} />}</>;
}
