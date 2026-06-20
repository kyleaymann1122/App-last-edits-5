---
name: Custom tab bar pattern
description: How the tab bar responds to swipe gestures and highlights tabs in real-time during swipe.
---

## The pattern

`TabSwipeContainer` (inside each tab screen) calls `setPendingTabIdx(t)` from `SwipeTabContext` as the user drags. The `CustomTabBar` component (in `(tabs)/_layout.tsx`) reads `pendingTabIdx` and uses it to determine which tab appears "active" during a swipe, even before navigation completes.

## Key implementation details

- Filter hidden routes by role: `new Set(isWorker ? ['map', 'requests'] : ['notifications'])` — do NOT try to read `options.href` from descriptors, it's unreliable.
- `visibleRoutes = state.routes.filter(r => !hiddenRouteNames.has(r.name))`
- `currentVisibleIdx = visibleRoutes.findIndex(r => r.key === state.routes[state.index]?.key)`
- `activeIdx = pendingTabIdx !== null ? pendingTabIdx : currentVisibleIdx`
- Use `tabBar={(props) => <CustomTabBar {...props} />}` on `Tabs` — do NOT set `tabBarStyle: { display: 'none' }` in screenOptions alongside this.
- `@react-navigation/bottom-tabs` v7 is available; `BottomTabBarProps` can be imported from it.

**Why:** The built-in expo-router tab bar reads `state.index` (current route) only, so it can't update during a swipe until navigation commits. The custom tab bar reads `pendingTabIdx` as a live signal.

**How to apply:** Any time tab highlighting needs to track finger position during swipe (not just post-navigation).
