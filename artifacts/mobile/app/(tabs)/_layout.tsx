import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { BlurView } from "expo-blur";
import { isLiquidGlassAvailable } from "expo-glass-effect";
import { Tabs } from "expo-router";
import { Icon, Label, NativeTabs } from "expo-router/unstable-native-tabs";
import { SymbolView } from "expo-symbols";
import { Feather } from "@expo/vector-icons";
import React from "react";
import { Platform, Pressable, StyleSheet, Text, View, useColorScheme } from "react-native";
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp } from "@/context/AppContext";
import { useLanguage } from "@/context/LanguageContext";
import { useColors } from "@/hooks/useColors";
import { useSwipeTab } from "@/context/SwipeTabContext";

function PlusTabIcon() {
  return (
    <View style={plusStyles.container}>
      <Feather name="plus" size={28} color="#fff" />
    </View>
  );
}

const plusStyles = StyleSheet.create({
  container: {
    backgroundColor: '#22C55E',
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    shadowColor: '#22C55E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.45,
    shadowRadius: 10,
    elevation: 10,
    borderWidth: 3,
    borderColor: '#fff',
  },
});

function CustomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const colors = useColors();
  const { pendingTabIdx } = useSwipeTab();
  const insets = useSafeAreaInsets();
  const { user, getUnreadCount, getUnreadNotificationsCount } = useApp();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const isIOS = Platform.OS === 'ios';
  const isWeb = Platform.OS === 'web';
  const isWorker = user?.role === 'worker';
  const unreadCount = user ? getUnreadCount(user.id) : 0;
  const notifCount = user ? getUnreadNotificationsCount(user.id) : 0;

  const hiddenRouteNames = new Set(isWorker ? ['map', 'requests'] : ['notifications']);
  const visibleRoutes = state.routes.filter(r => !hiddenRouteNames.has(r.name));
  const currentVisibleIdx = visibleRoutes.findIndex(r => r.key === state.routes[state.index]?.key);
  const activeIdx = pendingTabIdx !== null ? pendingTabIdx : currentVisibleIdx;

  const height = isWeb ? 84 : 64;

  return (
    <View style={[tabBarStyles.container, {
      height: height + (isWeb ? 0 : insets.bottom),
      paddingBottom: isWeb ? 0 : insets.bottom,
      borderTopColor: colors.border,
      backgroundColor: isIOS ? 'transparent' : colors.card,
    }]}>
      {isIOS && (
        <BlurView
          intensity={100}
          tint={isDark ? 'dark' : 'light'}
          style={StyleSheet.absoluteFill}
        />
      )}
      {visibleRoutes.map((route, vi) => {
        const options = descriptors[route.key].options;
        const isFocused = activeIdx === vi;
        const isPlus = !isWorker && route.name === 'request';
        const activeColor = isPlus ? '#22C55E' : colors.primary;
        const color = isFocused ? activeColor : colors.mutedForeground;

        let badge: number | undefined;
        if (route.name === 'request' && isWorker && unreadCount > 0) badge = unreadCount;
        if (route.name === 'notifications' && notifCount > 0) badge = notifCount;

        return (
          <Pressable
            key={route.key}
            onPress={() => navigation.navigate(route.name)}
            style={[tabBarStyles.tab, isPlus && { marginTop: -6 }]}
            accessibilityRole="button"
            accessibilityState={{ selected: isFocused }}
          >
            {isPlus ? (
              <PlusTabIcon />
            ) : (
              <View style={tabBarStyles.iconWrap}>
                {options.tabBarIcon?.({ focused: isFocused, color, size: 22 })}
                {badge ? (
                  <View style={tabBarStyles.badge}>
                    <Text style={tabBarStyles.badgeText}>{badge > 99 ? '99+' : badge}</Text>
                  </View>
                ) : null}
              </View>
            )}
            {!isPlus && (
              <Text
                style={[tabBarStyles.label, { color, marginBottom: isWeb ? 8 : 2 }]}
                numberOfLines={1}
              >
                {(options.title as string) ?? route.name}
              </Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const tabBarStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderTopWidth: 1,
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    elevation: 0,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingTop: 8,
  },
  iconWrap: { position: 'relative' },
  badge: {
    position: 'absolute',
    top: -4,
    right: -8,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: { color: '#fff', fontSize: 10, fontFamily: 'Cairo_600SemiBold' },
  label: { fontSize: 11, fontFamily: 'Cairo_600SemiBold' },
});

function NativeTabLayout() {
  const { user, getUnreadCount, getUnreadNotificationsCount } = useApp();
  const { t, isRTL } = useLanguage();
  const isWorker = user?.role === "worker";
  const notifCount = user ? getUnreadNotificationsCount(user.id) : 0;

  return (
    <NativeTabs>
      <NativeTabs.Trigger name="index">
        <Icon sf={{ default: "house", selected: "house.fill" }} />
        <Label>{isWorker ? (isRTL ? 'الرئيسية' : 'Home') : t.home}</Label>
      </NativeTabs.Trigger>
      {!isWorker && (
        <NativeTabs.Trigger name="map">
          <Icon sf={{ default: "map", selected: "map.fill" }} />
          <Label>{t.map}</Label>
        </NativeTabs.Trigger>
      )}
      <NativeTabs.Trigger name="request">
        <Icon sf={isWorker
          ? { default: "message", selected: "message.fill" }
          : { default: "plus.circle", selected: "plus.circle.fill" }}
        />
        <Label>{isWorker ? (isRTL ? 'المحادثات' : 'Messages') : t.request}</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="requests">
        <Icon sf={{ default: "doc.text", selected: "doc.text.fill" }} />
        <Label>{isWorker ? (isRTL ? 'الطلبات' : 'Requests') : t.myRequests}</Label>
      </NativeTabs.Trigger>
      {isWorker && (
        <NativeTabs.Trigger name="notifications">
          <Icon sf={{ default: "bell", selected: "bell.fill" }} />
          <Label>{isRTL ? 'الإشعارات' : 'Notifications'}</Label>
        </NativeTabs.Trigger>
      )}
      <NativeTabs.Trigger name="profile">
        <Icon sf={{ default: "person", selected: "person.fill" }} />
        <Label>{t.myProfile}</Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

function ClassicTabLayout() {
  const colors = useColors();
  const { t, isRTL } = useLanguage();
  const { user } = useApp();
  const isWorker = user?.role === "worker";
  const isIOS = Platform.OS === "ios";

  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: isWorker ? (isRTL ? 'الرئيسية' : 'Home') : t.home,
          tabBarIcon: ({ color }) =>
            isIOS ? (
              <SymbolView name="house" tintColor={color} size={22} />
            ) : (
              <Feather name="home" size={22} color={color} />
            ),
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: t.map,
          href: isWorker ? null : undefined,
          tabBarIcon: ({ color }) =>
            isIOS ? (
              <SymbolView name="map" tintColor={color} size={22} />
            ) : (
              <Feather name="map" size={22} color={color} />
            ),
        }}
      />
      <Tabs.Screen
        name="request"
        options={{
          title: isWorker ? (isRTL ? 'المحادثات' : 'Messages') : t.request,
          tabBarIcon: ({ color }) =>
            isWorker ? (
              isIOS ? (
                <SymbolView name="message" tintColor={color} size={22} />
              ) : (
                <Feather name="message-circle" size={22} color={color} />
              )
            ) : (
              <PlusTabIcon />
            ),
        }}
      />
      <Tabs.Screen
        name="requests"
        options={{
          title: t.myRequests,
          href: isWorker ? null : undefined,
          tabBarIcon: ({ color }) =>
            isIOS ? (
              <SymbolView name="doc.text" tintColor={color} size={22} />
            ) : (
              <Feather name="file-text" size={22} color={color} />
            ),
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: isRTL ? 'الإشعارات' : 'Notifications',
          href: !isWorker ? null : undefined,
          tabBarIcon: ({ color }) =>
            isIOS ? (
              <SymbolView name="bell" tintColor={color} size={22} />
            ) : (
              <Feather name="bell" size={22} color={color} />
            ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t.myProfile,
          tabBarIcon: ({ color }) =>
            isIOS ? (
              <SymbolView name="person" tintColor={color} size={22} />
            ) : (
              <Feather name="user" size={22} color={color} />
            ),
        }}
      />
    </Tabs>
  );
}

export default function TabLayout() {
  if (isLiquidGlassAvailable()) {
    return <NativeTabLayout />;
  }
  return <ClassicTabLayout />;
}
