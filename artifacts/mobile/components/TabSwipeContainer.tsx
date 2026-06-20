import { router, usePathname } from 'expo-router';
import React, { useRef } from 'react';
import { Animated, PanResponder, Platform, View, useWindowDimensions } from 'react-native';
import { useApp } from '@/context/AppContext';
import { useLanguage } from '@/context/LanguageContext';
import { useColors } from '@/hooks/useColors';
import { useSwipeTab } from '@/context/SwipeTabContext';

// Customer tabs — notifications moved to header icons (not in bottom nav)
const CUSTOMER_TABS = ['/', '/map', '/request', '/requests', '/profile'] as const;
const WORKER_TABS  = ['/', '/request', '/notifications', '/profile'] as const;

// Screens where swipe should be disabled (map has its own pan gestures)
const SWIPE_DISABLED = new Set(['/map']);

const MIN_DX      = 14;   // minimum px before we claim the gesture
const ANGLE_GUARD = 2.8;  // |dx| must exceed |dy| × this to avoid triggering on scroll
const TRIGGER     = 0.30; // fraction of screen width needed to commit
const TRIGGER_VEL = 0.38; // velocity (px/ms) shortcut to commit

export function TabSwipeContainer({ children }: { children: React.ReactNode }) {
  const { width } = useWindowDimensions();
  const { user } = useApp();
  const { isRTL } = useLanguage();
  const colors = useColors();
  const pathname = usePathname();
  const { setPendingTabIdx } = useSwipeTab();

  const isWorker = user?.role === 'worker';
  const tabs = (isWorker ? WORKER_TABS : CUSTOMER_TABS) as readonly string[];

  const segments = pathname.split('/').filter(Boolean);
  const basePath = segments.length === 0 ? '/' : '/' + segments[0];
  const idx = tabs.indexOf(basePath as any);

  const swipeDisabled = SWIPE_DISABLED.has(basePath) || idx === -1;
  const hasPrev = idx > 0;
  const hasNext = idx < tabs.length - 1;

  const translateX = useRef(new Animated.Value(0)).current;
  const activeRef  = useRef(false);

  // Explicit RTL styling (no I18nManager.forceRTL) means gesture directions are same as LTR:
  //   swipe left  (dx < 0) → navigate to tabs[idx + 1]  (next in array)
  //   swipe right (dx > 0) → navigate to tabs[idx - 1]  (prev in array)
  // isRTL only affects which side the ghost panel comes from.
  function targetIdx(dx: number): number | null {
    if (!isRTL) {
      if (dx < 0 && hasNext) return idx + 1;
      if (dx > 0 && hasPrev) return idx - 1;
    } else {
      // In RTL visual layout swiping right feels like "next"
      if (dx > 0 && hasNext) return idx + 1;
      if (dx < 0 && hasPrev) return idx - 1;
    }
    return null;
  }

  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onStartShouldSetPanResponderCapture: () => false,

    onMoveShouldSetPanResponder: (_, { dx, dy }) => {
      if (swipeDisabled) return false;
      if (Math.abs(dx) < MIN_DX) return false;
      if (Math.abs(dy) * ANGLE_GUARD > Math.abs(dx)) return false;
      return targetIdx(dx) !== null;
    },
    onMoveShouldSetPanResponderCapture: () => false,

    onPanResponderGrant: () => {
      activeRef.current = true;
      translateX.stopAnimation();
      translateX.setValue(0);
    },

    onPanResponderMove: (_, { dx }) => {
      if (!activeRef.current) return;
      const t = targetIdx(dx);
      if (t !== null) {
        translateX.setValue(dx);
        setPendingTabIdx(Math.abs(dx) > width * 0.07 ? t : null);
      } else {
        // Rubber-band in blocked direction
        translateX.setValue(dx * 0.06);
        setPendingTabIdx(null);
      }
    },

    onPanResponderRelease: (_, { dx, vx }) => {
      activeRef.current = false;
      setPendingTabIdx(null);
      const t = targetIdx(dx);
      const committed =
        t !== null &&
        (Math.abs(dx) > width * TRIGGER || Math.abs(vx) > TRIGGER_VEL);

      if (committed && t !== null) {
        const dir = dx > 0 ? 1 : -1;
        Animated.timing(translateX, {
          toValue: dir * width,
          duration: 210,
          useNativeDriver: true,
        }).start(() => {
          translateX.setValue(0);
          router.push(tabs[t] as any);
        });
      } else {
        Animated.spring(translateX, {
          toValue: 0,
          useNativeDriver: true,
          tension: 190,
          friction: 24,
        }).start();
      }
    },

    onPanResponderTerminate: () => {
      activeRef.current = false;
      setPendingTabIdx(null);
      Animated.spring(translateX, {
        toValue: 0,
        useNativeDriver: true,
        tension: 190,
        friction: 24,
      }).start();
    },
  })).current;

  if (swipeDisabled) {
    return <View style={{ flex: 1 }}>{children}</View>;
  }

  // Ghost panels slide in from edge as current screen slides away.
  // LTR: next ghost rests at +width (right), slides to 0 when dx → -width.
  //      prev ghost rests at -width (left), slides to 0 when dx → +width.
  // RTL: directions are mirrored.
  const nextGhostX = translateX.interpolate({
    inputRange: [-width, 0, width],
    outputRange: isRTL ? [0, width, width * 2] : [0, width, width * 2],
    extrapolate: 'clamp',
  });
  const prevGhostX = translateX.interpolate({
    inputRange: [-width, 0, width],
    outputRange: isRTL ? [-width * 2, -width, 0] : [-width * 2, -width, 0],
    extrapolate: 'clamp',
  });

  // Dim overlay deepens as current screen slides away
  const dimOpacity = translateX.interpolate({
    inputRange: [-width * 0.7, 0, width * 0.7],
    outputRange: [0.14, 0, 0.14],
    extrapolate: 'clamp',
  });

  const isNative = Platform.OS !== 'web';

  return (
    <View style={{ flex: 1, overflow: 'hidden' }} {...pan.panHandlers}>
      {/* Next ghost — slides in from right (LTR) */}
      {hasNext && (
        <Animated.View
          style={{
            position: 'absolute', top: 0, bottom: 0, left: 0, right: 0,
            backgroundColor: colors.background,
            transform: [{ translateX: nextGhostX }],
          }}
        >
          {/* Leading-edge shadow on native */}
          {isNative && (
            <View style={{
              position: 'absolute', top: 0, bottom: 0, left: 0, width: 20,
              shadowColor: '#000', shadowOffset: { width: -5, height: 0 },
              shadowOpacity: 0.2, shadowRadius: 8,
              elevation: 12, backgroundColor: colors.background,
            }} />
          )}
        </Animated.View>
      )}

      {/* Prev ghost — slides in from left (LTR) */}
      {hasPrev && (
        <Animated.View
          style={{
            position: 'absolute', top: 0, bottom: 0, left: 0, right: 0,
            backgroundColor: colors.background,
            transform: [{ translateX: prevGhostX }],
          }}
        >
          {isNative && (
            <View style={{
              position: 'absolute', top: 0, bottom: 0, right: 0, width: 20,
              shadowColor: '#000', shadowOffset: { width: 5, height: 0 },
              shadowOpacity: 0.2, shadowRadius: 8,
              elevation: 12, backgroundColor: colors.background,
            }} />
          )}
        </Animated.View>
      )}

      {/* Current screen with dim overlay */}
      <Animated.View style={{ flex: 1, transform: [{ translateX }] }}>
        {children}
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: '#000',
            opacity: dimOpacity,
          }}
        />
      </Animated.View>
    </View>
  );
}
