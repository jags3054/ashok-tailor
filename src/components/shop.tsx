'use client';
import { createContext, useContext } from 'react';
import type { Karigar, Profile, Settings, StyleOption } from '@/lib/types';

export type Shop = {
  me: Profile; owner: boolean; settings: Settings; rates: Record<string, number>; options: StyleOption[]; karigars: Karigar[];
  reload: () => Promise<void>; toast: (text: string, bad?: boolean) => void;
};
export const ShopContext = createContext<Shop | null>(null);
export function useShop() {
  const s = useContext(ShopContext);
  if (!s) throw new Error('useShop must be used inside the app layout');
  return s;
}
