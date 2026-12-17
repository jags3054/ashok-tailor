import { toCanvas } from 'html-to-image';

/** Turns the bill on the page into a one-page PDF. It is drawn by the browser, so names in Marathi also come out right. */
export async function elementToPdf(el: HTMLElement): Promise<Blob> {
  await document.fonts.ready;
  await Promise.all(Array.from(el.querySelectorAll('img'), (i) => i.decode().catch(() => undefined)));
  const opts = { pixelRatio: 2.5, backgroundColor: '#ffffff' };
  // Safari leaves pictures out of the first drawing, so there it is drawn twice.
  if (/^((?!chrome|android|crios).)*safari/i.test(navigator.userAgent)) await toCanvas(el, opts);
  const canvas = await toCanvas(el, opts);
  const jpeg = await new Promise<Blob>((ok, no) => canvas.toBlob((b) => b ? ok(b) : no(new Error('The bill PDF could not be made. Try again.')), 'image/jpeg', 0.92));
  return jpegPdf(new Uint8Array(await jpeg.arrayBuffer()), canvas.width, canvas.height);
}

/** A5 wide. The page grows when a long bill needs more height. */
function jpegPdf(img: Uint8Array, w: number, h: number): Blob {
  const W = 419.53; const ih = W * h / w; const H = Math.max(595.28, ih);
  const enc = new TextEncoder(); const parts: Uint8Array[] = []; const at: number[] = []; let size = 0;
  const put = (x: string | Uint8Array) => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); size += b.length; };
  const obj = (n: number, body: string, data?: Uint8Array) => { at[n] = size; put(`${n} 0 obj\n${body}\n`); if (data) { put('stream\n'); put(data); put('\nendstream\n'); } put('endobj\n'); };
  const draw = enc.encode(`q ${W} 0 0 ${ih.toFixed(2)} 0 ${(H - ih).toFixed(2)} cm /Bill Do Q`);
  put('%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H.toFixed(2)}] /Resources << /XObject << /Bill 4 0 R >> >> /Contents 5 0 R >>`);
  obj(4, `<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.length} >>`, img);
  obj(5, `<< /Length ${draw.length} >>`, draw);
  const xref = size;
  put(`xref\n0 6\n0000000000 65535 f \n${at.slice(1).map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts as BlobPart[], { type: 'application/pdf' });
}
