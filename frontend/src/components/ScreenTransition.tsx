import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { AppScreen } from '../types';

interface Props {
  screenKey: AppScreen;
  children: ReactNode;
}

/**
 * Wraps screen content in a fade + subtle vertical slide transition.
 * IMPORTANT: always renders live `children` for the current screen so that
 * prop updates inside children (e.g. result loading) are never stale.
 * Only caches a snapshot of the *exiting* screen during the 160ms fade-out.
 */
export default function ScreenTransition({ screenKey, children }: Props) {
  const [phase, setPhase] = useState<'visible' | 'exiting' | 'entering'>('visible');
  const [exitSnapshot, setExitSnapshot] = useState<ReactNode>(null);
  const prevKeyRef = useRef(screenKey);

  const prefersReduced =
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;

  useEffect(() => {
    if (screenKey === prevKeyRef.current) return;

    if (prefersReduced) {
      prevKeyRef.current = screenKey;
      setExitSnapshot(null);
      setPhase('visible');
      return;
    }

    // Capture exiting screen, start fade-out
    setExitSnapshot(exitSnapshot); // keep previous children visible during exit
    setPhase('exiting');

    const exitTimer = setTimeout(() => {
      prevKeyRef.current = screenKey;
      setExitSnapshot(null);
      setPhase('entering');
    }, 160);

    const enterTimer = setTimeout(() => {
      setPhase('visible');
    }, 360);

    return () => {
      clearTimeout(exitTimer);
      clearTimeout(enterTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screenKey]);

  const style: React.CSSProperties =
    phase === 'exiting'
      ? { opacity: 0, transform: 'translateY(-6px)', transition: 'opacity 160ms ease-out, transform 160ms ease-out' }
      : phase === 'entering'
      ? { opacity: 0, transform: 'translateY(8px)', transition: 'none' }
      : { opacity: 1, transform: 'translateY(0)', transition: 'opacity 200ms ease-out, transform 200ms ease-out' };

  return (
    <div style={style}>
      {phase === 'exiting' && exitSnapshot ? exitSnapshot : children}
    </div>
  );
}
