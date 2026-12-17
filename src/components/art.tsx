/** Garment and menu icons. */
const SHIRT = 'M17 7l-11 6 4 10 5-2v20h18V21l5 2 4-10-11-6c-2 4-12 4-14 0z';
const PANT = 'M14 6h20l3 36h-9l-4-24-4 24h-9z';
const COAT = 'M17 6L7 12 5 38h6v5h26v-5h6l-2-26-10-6-7 14z';
const SHAPES: Record<string, { d: string[]; line?: string[] }> = {
  shirt: { d: [SHIRT], line: ['M24 10v31', 'M17 7l7 5 7-5', 'M27 22h5v5h-5z'] },
  pant: { d: [PANT], line: ['M14 11h20', 'M24 11v7', 'M15 12l3 5', 'M33 12l-3 5'] },
  blazer: { d: [COAT], line: ['M17 6l7 22 7-22', 'M24 28v15', 'M11 38V22', 'M37 38V22', 'M28 33h6'] },
  two_piece: { d: [COAT], line: ['M17 6l7 22 7-22', 'M24 13l-2 4 2 10 2-10z', 'M24 28v15', 'M11 38V22', 'M37 38V22'] },
  three_piece: { d: [COAT], line: ['M17 6l7 26 7-26', 'M18 20l6 6 6-6', 'M24 26v17', 'M11 38V22', 'M37 38V22', 'M22 31h0M22 36h0'] },
  vjacket: { d: ['M16 6l-4 8v27l12 3 12-3V14l-4-8-8 15z'], line: ['M24 21v23', 'M15 32h6', 'M27 32h6', 'M27 26h0M27 37h0'] },
  sherwani: { d: ['M18 5L8 10 6 33h6v11h24V33h6l-2-23-10-5z'], line: ['M18 5v5h12V5', 'M24 10v20', 'M24 30l-3 14', 'M24 30l3 14', 'M12 33V20', 'M36 33V20', 'M21 15h6M21 20h6M21 25h6'] },
  safari: { d: ['M17 7L6 13l3 12 5-2v19h20V23l5 2 3-12-11-6z'], line: ['M17 7l7 7 7-7', 'M24 14v28', 'M16 20h6v6h-6z', 'M26 20h6v6h-6z', 'M16 32h6v6h-6z', 'M26 32h6v6h-6z'] },
  other: { d: [], line: ['M8 40L34 12', 'M34 12c2-5 7-6 8-4s-2 6-7 8', 'M8 40c6 6 12-4 18 0s10 2 14-4', 'M36 11l2-1'] },
};
export function GarmentIcon({ name }: { name: string }) {
  const s = SHAPES[name] ?? SHAPES.other;
  return <svg className="gicon" viewBox="0 0 48 48" aria-hidden="true" focusable="false">{s.d.map((d) => <path key={d} className="cloth" d={d} />)}{s.line?.map((d) => <path key={d} className="seam" d={d} />)}</svg>;
}

const NAV: Record<string, string[]> = {
  '/': ['M4 11l8-7 8 7v9H4z', 'M10 20v-6h4v6'],
  '/orders/new': ['M5 4h10l4 4v12H5z', 'M12 10v7M8.5 13.500h7'],
  '/orders': ['M4 8h16v12H4z', 'M8 8c0-6 8-6 8 0', 'M8 14l3 3 5-5'],
  '/work': ['M6 8a2.5 2.5 0 1 0 0-.1zM6 18a2.5 2.5 0 1 0 0-.1z', 'M8 9.500L20 18M8 16.500L20 7'],
  '/customers': ['M8 8a4 4 0 1 0 8 0 4 4 0 0 0-8 0z', 'M4 21c1-9 15-9 16 0'],
  '/reports': ['M4 20h16', 'M7 20v-6M12 20V6M17 20v-9'],
  '/settings': ['M4 7h9M17 7h3M4 17h3M11 17h9', 'M13 7a2 2 0 1 0 4 0 2 2 0 0 0-4 0zM7 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0z'],
};
export const NavIcon = ({ href }: { href: string }) => <svg className="nicon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">{NAV[href]?.map((d) => <path key={d} d={d} />)}</svg>;
