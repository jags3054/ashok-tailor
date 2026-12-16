/** The shop's own board. To change it, replace public/shop-logo.png. */
export function ShopLogo({ className }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={'shop-logo ' + (className ?? '')} src="/shop-logo.png" width={900} height={396} alt="Ashok Tailors" />;
}
