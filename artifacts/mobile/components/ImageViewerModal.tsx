import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React, { useEffect, useRef, useState } from 'react';
import { Dimensions, Modal, ScrollView, StyleSheet, Text, Pressable, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width, height } = Dimensions.get('window');

interface Props {
  uri: string | null;
  visible: boolean;
  onClose: () => void;
  uris?: string[];
  initialIndex?: number;
}

function SingleImageView({ uri, onClose }: { uri: string; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const savedTx = useSharedValue(0);
  const savedTy = useSharedValue(0);

  function reset() {
    scale.value = withTiming(1);
    savedScale.value = 1;
    tx.value = withTiming(0);
    ty.value = withTiming(0);
    savedTx.value = 0;
    savedTy.value = 0;
  }

  const pinch = Gesture.Pinch()
    .onUpdate(e => { scale.value = Math.max(1, savedScale.value * e.scale); })
    .onEnd(() => {
      savedScale.value = scale.value;
      if (scale.value <= 1) { scale.value = withTiming(1); tx.value = withTiming(0); ty.value = withTiming(0); savedTx.value = 0; savedTy.value = 0; }
    });

  const pan = Gesture.Pan()
    .onUpdate(e => { if (scale.value > 1) { tx.value = savedTx.value + e.translationX; ty.value = savedTy.value + e.translationY; } })
    .onEnd(() => { savedTx.value = tx.value; savedTy.value = ty.value; });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      if (scale.value > 1) {
        scale.value = withTiming(1); savedScale.value = 1; tx.value = withTiming(0); ty.value = withTiming(0); savedTx.value = 0; savedTy.value = 0;
      } else {
        scale.value = withTiming(2.5); savedScale.value = 2.5;
      }
    });

  const composed = Gesture.Simultaneous(pinch, pan, doubleTap);
  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: scale.value }],
  }));

  return (
    <View style={styles.overlay}>
      <Pressable onPress={() => { reset(); onClose(); }} style={[styles.closeBtn, { top: insets.top + 10 }]} hitSlop={10}>
        <Feather name="x" size={26} color="#fff" />
      </Pressable>
      <GestureDetector gesture={composed}>
        <Animated.View style={[styles.imgWrap, animStyle]}>
          <Image source={{ uri }} style={styles.img} contentFit="contain" />
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

function MultiImageView({ uris, initialIndex = 0, onClose }: { uris: string[]; initialIndex?: number; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const [currentIndex, setCurrentIndex] = useState(initialIndex);

  useEffect(() => {
    if (scrollRef.current && initialIndex > 0) {
      setTimeout(() => {
        scrollRef.current?.scrollTo({ x: initialIndex * width, animated: false });
      }, 50);
    }
  }, [initialIndex]);

  return (
    <View style={styles.overlay}>
      <Pressable onPress={onClose} style={[styles.closeBtn, { top: insets.top + 10 }]} hitSlop={10}>
        <Feather name="x" size={26} color="#fff" />
      </Pressable>
      {uris.length > 1 && (
        <View style={[styles.counter, { top: insets.top + 10 }]}>
          <Text style={styles.counterText}>{currentIndex + 1} / {uris.length}</Text>
        </View>
      )}
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onMomentumScrollEnd={e => {
          const idx = Math.round(e.nativeEvent.contentOffset.x / width);
          setCurrentIndex(idx);
        }}
        style={{ flex: 1, width }}
      >
        {uris.map((uri, i) => (
          <View key={i} style={styles.pageWrap}>
            <Image source={{ uri }} style={styles.img} contentFit="contain" />
          </View>
        ))}
      </ScrollView>
      {uris.length > 1 && (
        <View style={[styles.dots, { bottom: insets.bottom + 20 }]}>
          {uris.map((_, i) => (
            <View key={i} style={[styles.dot, i === currentIndex && styles.dotActive]} />
          ))}
        </View>
      )}
    </View>
  );
}

export function ImageViewerModal({ uri, visible, onClose, uris, initialIndex = 0 }: Props) {
  const allUris = uris && uris.length > 0 ? uris : (uri ? [uri] : []);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <GestureHandlerRootView style={styles.root}>
        {allUris.length > 1 ? (
          <MultiImageView uris={allUris} initialIndex={initialIndex} onClose={onClose} />
        ) : allUris.length === 1 ? (
          <SingleImageView uri={allUris[0]} onClose={onClose} />
        ) : null}
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.95)', alignItems: 'center', justifyContent: 'center' },
  closeBtn: {
    position: 'absolute', right: 18, zIndex: 10,
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center', justifyContent: 'center',
  },
  counter: {
    position: 'absolute', left: '50%', zIndex: 10,
    transform: [{ translateX: -40 }],
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 12, paddingHorizontal: 12, paddingVertical: 4,
  },
  counterText: { color: '#fff', fontSize: 14, fontFamily: 'Cairo_600SemiBold' },
  imgWrap: { width, height, alignItems: 'center', justifyContent: 'center' },
  img: { width, height },
  pageWrap: { width, height, alignItems: 'center', justifyContent: 'center' },
  dots: { position: 'absolute', flexDirection: 'row', gap: 6, alignSelf: 'center' },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.4)' },
  dotActive: { backgroundColor: '#fff', width: 18 },
});
