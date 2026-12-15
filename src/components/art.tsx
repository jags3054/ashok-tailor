/** Original drawings for the shop: the master tailor and the garment icons. */
export function Master({ className }: { className?: string }) {
  const ticks = (x: number, y: number, n: number) => Array.from({ length: n }, (_, i) => <path key={i} d={`M${x} ${y + i * 9}h${i % 2 ? 5 : 9}`} />);
  return (
    <svg className={className} viewBox="30 10 214 226" aria-hidden="true" focusable="false">
      {/* shirt and arms */}
      <path d="M36 236c0-52 14-76 50-84l34-8 34 8c36 8 50 32 50 84z" fill="#fbfaf4" />
      <path d="M62 236c2-22 1-38-4-50M178 236c-2-22-1-38 4-50" stroke="#c9d3ce" strokeWidth="3" fill="none" strokeLinecap="round" />
      {/* waistcoat */}
      <path d="M78 155c-8 20-8 50-6 81h96c2-31 2-61-6-81l-18-6-24 46-24-46z" fill="#8f2d2b" />
      <path d="M120 195v41" stroke="#6d1f1e" strokeWidth="2.5" />
      <circle cx="126" cy="208" r="3.4" fill="#f4c430" /><circle cx="126" cy="226" r="3.4" fill="#f4c430" />
      <path d="M144 212h18v12h-18z" fill="#7a2523" /><path d="M146 212l4-10 5 10 4-8 1 8z" fill="#f4c430" />
      {/* neck and collar */}
      <path d="M103 128h34v24l-17 16-17-16z" fill="#b97a4e" /><path d="M103 138c10 9 24 9 34 0v8c-10 9-24 9-34 0z" fill="#a0653d" />
      <path d="M101 142l19 25-15 14-16-29zM139 142l-19 25 15 14 16-29z" fill="#fff" stroke="#c9d3ce" strokeWidth="1.5" strokeLinejoin="round" />
      {/* head */}
      <ellipse cx="74" cy="92" rx="9" ry="13" fill="#b97a4e" /><ellipse cx="166" cy="92" rx="9" ry="13" fill="#b97a4e" />
      <path d="M76 74c0-32 18-46 44-46s44 14 44 46v22c0 30-20 48-44 48S76 126 76 96z" fill="#cb8b5c" />
      <path d="M72 84c-6-40 12-66 50-66 36 0 52 26 46 66l-7 0c0-16-4-26-12-32-20 6-44 4-58-5-8 8-12 20-12 37z" fill="#2a2523" />
      <path d="M72 84c-1-8-1-14 0-20l7 4c-1 5-1 10 0 16zM168 84c1-8 1-14 0-20l-7 4c1 5 1 10 0 16z" fill="#8d8a86" />
      {/* face */}
      <path d="M88 77c6-6 15-6 21-2M131 75c6-4 15-4 21 2" stroke="#2a2523" strokeWidth="4.5" fill="none" strokeLinecap="round" />
      <circle cx="100" cy="92" r="4" fill="#2a2523" /><circle cx="140" cy="92" r="4" fill="#2a2523" />
      <g fill="rgba(255,255,255,.18)" stroke="#2f2a27" strokeWidth="3"><circle cx="100" cy="93" r="14.5" /><circle cx="140" cy="93" r="14.5" /></g>
      <path d="M114.5 91c3-3 8-3 11 0M85.5 91l-9-3M154.5 91l9-3" stroke="#2f2a27" strokeWidth="3" fill="none" />
      <path d="M120 94c-2 8-5 11-5 14 0 4 10 4 10 0" stroke="#a0653d" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M120 115c-8-5-20-3-28 8-2 2-5 2-7 1 3 8 22 10 35 1 13 9 32 7 35-1-2 1-5 1-7-1-8-11-20-13-28-8z" fill="#2a2523" />
      <path d="M109 129c6 5 16 5 22 0" stroke="#7d3f2c" strokeWidth="3" fill="none" strokeLinecap="round" />
      {/* tape around the neck */}
      <path d="M86 150c-10 4-12 18-12 30v50h17v-48c0-12 1-18 7-22zM154 150c10 4 12 18 12 30v36h-17v-34c0-12-1-18-7-22z" fill="#f4c430" stroke="#b98d10" strokeWidth="1.5" />
      <g stroke="#3b2f08" strokeWidth="1.8">{ticks(74.8, 180, 6)}{ticks(149.8, 180, 4)}</g>
      <path d="M74 226h17v6H74zM149 212h17v6h-17z" fill="#8a8f8c" />
      {/* raised hand with shears */}
      <path d="M194 236c4-26 8-44 14-58l20 8c-2 18-6 34-10 50z" fill="#fbfaf4" stroke="#c9d3ce" strokeWidth="2" />
      <path d="M206 180l24 9 2-9-24-9z" fill="#e4e9e6" stroke="#c9d3ce" strokeWidth="1.5" />
      <g fill="none" stroke="#c43d35" strokeWidth="6.5"><ellipse cx="205" cy="140" rx="9" ry="13" transform="rotate(-14 205 140)" /><ellipse cx="228" cy="147" rx="8" ry="12" transform="rotate(40 228 147)" /></g>
      <path d="M208 127l10-62c4 4 6 10 5 17l-9 47zM222 137l-22-58c-2 6-1 12 2 18l14 43z" fill="#cdd6d2" stroke="#7f8b86" strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="214" cy="115" r="3.2" fill="#5d6964" />
      <path d="M207 174c-6-8-8-20-3-27 4-5 9-3 10 3l1 5c3-5 9-5 11 0 4 1 6 5 5 10-1 8-3 12-5 17z" fill="#cb8b5c" />
      <path d="M215 155l-1 9M226 156l-2 9" stroke="#a0653d" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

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
