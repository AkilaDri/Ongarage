import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** The seconds since the caller appeared, running until `end`. With reduced motion it is at the end at once. */
export const useClock = (end: number) => {
  const [t, setT] = useState(0);
  useEffect(() => {
    let frame = 0;
    let live = true;
    const from = Date.now();
    const tick = () => {
      const now = (Date.now() - from) / 1000;
      setT(Math.min(end, now));
      if (now < end) frame = requestAnimationFrame(tick);
    };
    AccessibilityInfo.isReduceMotionEnabled().then((still) => {
      if (!live) return;
      if (still) setT(end);
      else tick();
    });
    return () => {
      live = false;
      cancelAnimationFrame(frame);
    };
  }, [end]);
  return t;
};
