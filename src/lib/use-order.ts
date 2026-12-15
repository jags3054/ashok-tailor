'use client';
import { useCallback, useEffect, useState } from 'react';
import { errorText, supabase } from './supabase';
import type { Order, OrderItem, Payment } from './types';

export function useOrder(id: string) {
  const [data, setData] = useState<{ order: Order; items: OrderItem[]; payments: Payment[] } | null>(null);
  const [err, setErr] = useState('');
  const load = useCallback(async () => {
    if (!/^\d+$/.test(id)) { setErr('Order not found.'); return; }
    const [o, i, p] = await Promise.all([
      supabase.from('orders_view').select('*').eq('id', id).maybeSingle(),
      supabase.from('order_items').select('*').eq('order_id', id).order('id'), supabase.from('payments').select('*').eq('order_id', id).order('id')]);
    const e = o.error || i.error || p.error;
    if (e) setErr(errorText(e)); else if (!o.data) setErr('Order not found.');
    else { setErr(''); setData({ order: o.data as Order, items: i.data as OrderItem[], payments: p.data as Payment[] }); }
  }, [id]);
  useEffect(() => { load(); }, [load]);
  return { data, err, load };
}
