import React, { useCallback, useRef } from 'react';
import { Animated, PanResponder, Platform, StyleProp, ViewStyle } from 'react-native';

/*
 * Swipe down anywhere on a pop-up to close it. A finger or mouse drag pulls the pop-up down; on the web a two-finger
 * touchpad swipe (or the wheel) past the top does the same. Neither closes it while something inside is scrolled down.
 */
export const useSwipeDownClose = (onClose: () => void) => {
  const dragY = useRef(new Animated.Value(0)).current;
  /** The pop-up's own scroll position, for phones: pass `onScroll` to its ScrollView. */
  const scrollY = useRef(0);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, g) => g.dy > 8 && g.dy > Math.abs(g.dx) * 1.5 && scrollY.current <= 0,
      onPanResponderMove: (_, g) => dragY.setValue(Math.max(0, g.dy)),
      onPanResponderTerminationRequest: () => false,
      onPanResponderRelease: (_, g) => {
        if (g.dy > 120 || g.vy > 0.8) closeRef.current();
        Animated.spring(dragY, { toValue: 0, stiffness: 220, damping: 26, useNativeDriver: true }).start();
      },
      onPanResponderTerminate: () => Animated.spring(dragY, { toValue: 0, useNativeDriver: true }).start(),
    })
  ).current;

  const unlisten = useRef<(() => void) | null>(null);
  const ref = useCallback((node: unknown) => {
    unlisten.current?.();
    unlisten.current = null;
    if (Platform.OS !== 'web' || !node) return;
    const el = node as HTMLElement;
    let pulled = 0;
    let last = 0;
    // A swipe that began by scrolling the content only scrolls it: closing takes a new one, started at the top.
    let armed = false;
    const onWheel = (e: WheelEvent) => {
      const fresh = e.timeStamp - last > 200;
      last = e.timeStamp;
      let scrolled = false;
      for (let n = e.target as HTMLElement | null; n && n !== el; n = n.parentElement) if (n.scrollTop > 0) scrolled = true;
      if (fresh) {
        pulled = 0;
        armed = !scrolled;
      }
      if (!armed || scrolled || e.deltaY >= 0 || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      pulled -= e.deltaY;
      if (pulled > 120) {
        armed = false;
        closeRef.current();
      }
    };
    el.addEventListener('wheel', onWheel, { passive: true });
    unlisten.current = () => el.removeEventListener('wheel', onWheel);
  }, []);

  const onScroll = useCallback((e: { nativeEvent: { contentOffset: { y: number } } }) => {
    scrollY.current = e.nativeEvent.contentOffset.y;
  }, []);

  return { ref, panHandlers: pan.panHandlers, dragY, scrollY, onScroll };
};

/** A pop-up's panel, for the ones that are not built on `Sheet`: swiping it down closes it. */
export const SwipeDownView: React.FC<{ onClose: () => void; style?: StyleProp<ViewStyle>; children: React.ReactNode }> = ({ onClose, style, children }) => {
  const { ref, panHandlers, dragY } = useSwipeDownClose(onClose);
  return (
    <Animated.View ref={ref} style={[style, { transform: [{ translateY: dragY }] }]} {...panHandlers}>
      {children}
    </Animated.View>
  );
};
