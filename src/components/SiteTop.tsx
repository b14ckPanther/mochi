'use client';

import { useEffect, useRef } from 'react';

/**
 * The top bar of the plans, sign-in and policy pages. It stays at the top and, once the page
 * has scrolled, gets the same dark glass as the home page's header, so text never runs under
 * it or under a phone's clock and battery.
 */
export default function SiteTop({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const on = () => { el.dataset.solid = window.scrollY > 12 ? 'true' : 'false'; };
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return <div ref={ref} className="site-top">{children}</div>;
}
