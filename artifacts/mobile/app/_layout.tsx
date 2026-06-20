import {
  Cairo_400Regular,
  Cairo_500Medium,
  Cairo_600SemiBold,
  Cairo_700Bold,
  useFonts,
} from "@expo-google-fonts/cairo";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, router } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AppProvider, useApp } from "@/context/AppContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { SwipeTabProvider } from "@/context/SwipeTabContext";
import { ToastProvider } from "@/context/ToastContext";
import { NotificationToastWatcher } from "@/components/NotificationToastWatcher";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function RootLayoutNav() {
  const { user, isLoading } = useApp();

  useEffect(() => {
    if (!isLoading) {
      if (!user) {
        router.replace("/onboarding");
      } else if (user.role === "admin") {
        router.replace("/admin");
      }
    }
  }, [user, isLoading]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false }} />
      <Stack.Screen name="sign-in" options={{ headerShown: false, presentation: "card" }} />
      <Stack.Screen name="admin-login" options={{ headerShown: false, presentation: "card" }} />
      <Stack.Screen name="help" options={{ headerShown: false, presentation: "card" }} />
      <Stack.Screen name="id-verification" options={{ headerShown: false, presentation: "card" }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false, gestureEnabled: false }} />
      <Stack.Screen name="worker/[id]" options={{ headerShown: false, presentation: "card" }} />
      <Stack.Screen name="worker-signup" options={{ headerShown: false, presentation: "card" }} />
      <Stack.Screen name="admin/index" options={{ headerShown: false, gestureEnabled: false }} />
      <Stack.Screen name="chat/[id]" options={{ headerShown: false, presentation: "card" }} />
      <Stack.Screen name="conversations" options={{ headerShown: false, presentation: "card" }} />
      <Stack.Screen name="navigation/[requestId]" options={{ headerShown: false, presentation: "card" }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Cairo_400Regular,
    Cairo_500Medium,
    Cairo_600SemiBold,
    Cairo_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <GestureHandlerRootView style={{ flex: 1 }}>
            <KeyboardProvider>
              <LanguageProvider>
                <AppProvider>
                  <ToastProvider>
                    <SwipeTabProvider>
                      <NotificationToastWatcher />
                      <RootLayoutNav />
                    </SwipeTabProvider>
                  </ToastProvider>
                </AppProvider>
              </LanguageProvider>
            </KeyboardProvider>
          </GestureHandlerRootView>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
