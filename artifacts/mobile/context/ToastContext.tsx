import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';

export type ToastType = 'success' | 'info' | 'warning' | 'error';

interface Toast {
  id: string;
  title: string;
  subtitle?: string;
  icon?: string;
  type?: ToastType;
  duration?: number;
}

interface ToastContextType {
  showToast: (
    title: string,
    opts?: { subtitle?: string; icon?: string; type?: ToastType; duration?: number }
  ) => void;
}

const ToastContext = createContext<ToastContextType>({ showToast: () => {} });

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback(
    (
      title: string,
      opts?: { subtitle?: string; icon?: string; type?: ToastType; duration?: number }
    ) => {
      const id = `toast_${Date.now()}_${Math.random()}`;
      const duration = opts?.duration ?? 4200;
      setToasts(prev => [...prev.slice(-2), { id, title, ...opts }]);
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== id));
      }, duration);
    },
    []
  );

  const dismiss = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: Toast[];
  onDismiss: (id: string) => void;
}) {
  const insets = useSafeAreaInsets();
  const top = (Platform.OS === 'web' ? 67 : insets.top) + 10;

  return (
    <View style={[styles.container, { top }]} pointerEvents="box-none">
      {toasts.map(toast => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </View>
  );
}

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: (id: string) => void }) {
  const colors = useColors();
  const slideAnim = useRef(new Animated.Value(-60)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.parallel([
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 80,
        friction: 9,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const bg =
    toast.type === 'warning'
      ? '#F59E0A'
      : toast.type === 'error'
      ? '#EF4444'
      : toast.type === 'info'
      ? '#6366F1'
      : colors.primary;

  return (
    <Animated.View
      style={[
        styles.toast,
        {
          backgroundColor: bg,
          opacity: opacityAnim,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      <Pressable
        onPress={() => onDismiss(toast.id)}
        style={styles.toastInner}
      >
        {toast.icon ? (
          <Text style={styles.toastIcon}>{toast.icon}</Text>
        ) : null}
        <View style={styles.toastTextGroup}>
          <Text style={styles.toastTitle} numberOfLines={2}>
            {toast.title}
          </Text>
          {toast.subtitle ? (
            <Text style={styles.toastSub} numberOfLines={1}>
              {toast.subtitle}
            </Text>
          ) : null}
        </View>
        <Text style={styles.toastDismiss}>✕</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 12,
    right: 12,
    zIndex: 9999,
    gap: 8,
    pointerEvents: 'box-none',
  },
  toast: {
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
    elevation: 14,
    overflow: 'hidden',
  },
  toastInner: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  toastIcon: {
    fontSize: 22,
  },
  toastTextGroup: {
    flex: 1,
    gap: 1,
  },
  toastTitle: {
    color: '#fff',
    fontSize: 14,
    fontFamily: 'Cairo_700Bold',
    textAlign: 'right',
    lineHeight: 21,
  },
  toastSub: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 12,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'right',
  },
  toastDismiss: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 13,
    paddingLeft: 2,
  },
});
