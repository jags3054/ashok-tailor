import type { Metadata, Viewport } from 'next';
import '@fontsource/mukta/400.css';
import '@fontsource/mukta/600.css';
import '@fontsource/mukta/700.css';
import '@fontsource/rozha-one/400.css';
import './globals.css';

export const metadata: Metadata = { title: 'Ashok Tailor', description: 'Orders, measurements and bills', robots: { index: false, follow: false } };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#12372f' };
export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
