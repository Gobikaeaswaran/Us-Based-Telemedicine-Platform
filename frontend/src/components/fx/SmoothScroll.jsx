import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { usePrefersReducedMotion } from '../../lib/fx';

gsap.registerPlugin(ScrollTrigger);

const ScrollContext = createContext({ lenis: null, scrollTo: () => {} });
export const useSmoothScroll = () => useContext(ScrollContext);

export default function SmoothScroll({ children, locked = false }) {
  const reduced = usePrefersReducedMotion();
  const [lenis, setLenis] = useState(null);

  useEffect(() => {
    if (reduced) return undefined;
    const instance = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      touchMultiplier: 1.4,
    });
    const sync = () => ScrollTrigger.update();
    const unsub = instance.on('scroll', sync);
    const tick = (time) => instance.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    setLenis(instance);
    return () => {
      gsap.ticker.remove(tick);
      if (typeof unsub === 'function') unsub();
      instance.destroy();
      setLenis(null);
    };
  }, [reduced]);

  useEffect(() => {
    if (lenis) {
      if (locked) lenis.stop();
      else lenis.start();
      return undefined;
    }
    document.documentElement.style.overflow = locked ? 'hidden' : '';
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, [lenis, locked]);

  const value = useMemo(
    () => ({
      lenis,
      scrollTo: (target, opts = {}) => {
        const el = typeof target === 'string' ? document.querySelector(target) : target;
        if (el == null) return;
        if (lenis) {
          lenis.scrollTo(el, { offset: typeof el === 'number' ? 0 : -72, duration: 1.4, ...opts });
        } else if (typeof el === 'number') {
          window.scrollTo(0, el);
        } else {
          el.scrollIntoView({ block: 'start' });
        }
      },
    }),
    [lenis]
  );

  return <ScrollContext.Provider value={value}>{children}</ScrollContext.Provider>;
}