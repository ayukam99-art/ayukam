import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Tracks Meta Pixel PageView events on client-side route transitions.
 * Skips the initial mount since index.html already fires the first PageView.
 */
export default function MetaPixelTracker() {
  const { pathname } = useLocation();
  const lastTrackedPathRef = useRef(pathname);

  useEffect(() => {
    if (pathname === lastTrackedPathRef.current) return;
    lastTrackedPathRef.current = pathname;

    if (typeof window !== 'undefined' && typeof window.fbq === 'function') {
      window.fbq('track', 'PageView');
    }
  }, [pathname]);

  return null;
}
