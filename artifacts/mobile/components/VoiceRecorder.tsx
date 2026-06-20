import { Feather } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useColors } from '@/hooks/useColors';

type State = 'idle' | 'requesting' | 'recording' | 'preview' | 'sending';

interface Props {
  onSend: (uri: string, duration: number) => Promise<void>;
  onCancel: () => void;
}

export function VoiceRecorder({ onSend, onCancel }: Props) {
  const colors = useColors();
  const [state, setState] = useState<State>('idle');
  const [duration, setDuration] = useState(0);
  const [playbackPos, setPlaybackPos] = useState(0);
  const [playbackTotal, setPlaybackTotal] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [recordedUri, setRecordedUri] = useState<string | null>(null);

  const recordingRef = useRef<Audio.Recording | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const pulseLoop = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      recordingRef.current?.stopAndUnloadAsync().catch(() => {});
      soundRef.current?.unloadAsync().catch(() => {});
    };
  }, []);

  function startPulse() {
    pulseAnim.setValue(1);
    pulseLoop.current = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.3, duration: 600, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      ])
    );
    pulseLoop.current.start();
  }

  function stopPulse() {
    pulseLoop.current?.stop();
    Animated.timing(pulseAnim, { toValue: 1, duration: 150, useNativeDriver: true }).start();
  }

  async function startRecording() {
    if (Platform.OS === 'web') {
      Alert.alert('غير متاح', 'التسجيل الصوتي غير متاح على الويب.');
      return;
    }
    setState('requesting');
    try {
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('لا يوجد إذن', 'تحتاج للسماح بالوصول إلى الميكروفون لتسجيل الرسائل الصوتية.');
        setState('idle');
        onCancel();
        return;
      }
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const recording = new Audio.Recording();
      await recording.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      await recording.startAsync();
      recordingRef.current = recording;
      setState('recording');
      setDuration(0);
      startPulse();
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      timerRef.current = setInterval(() => setDuration(d => d + 1), 1000);
    } catch {
      setState('idle');
    }
  }

  async function stopRecording() {
    if (!recordingRef.current) return;
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    stopPulse();
    try {
      await recordingRef.current.stopAndUnloadAsync();
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false, playsInSilentModeIOS: true });
      const uri = recordingRef.current.getURI();
      recordingRef.current = null;
      if (uri && duration >= 1) {
        setRecordedUri(uri);
        setState('preview');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        setState('idle');
        Alert.alert('رسالة قصيرة', 'سجّل لمدة ثانية على الأقل.');
      }
    } catch {
      setState('idle');
    }
  }

  async function togglePlayback() {
    if (!recordedUri) return;
    if (isPlaying && soundRef.current) {
      await soundRef.current.pauseAsync().catch(() => {});
      setIsPlaying(false);
      return;
    }
    try {
      if (!soundRef.current) {
        const { sound } = await Audio.Sound.createAsync({ uri: recordedUri });
        soundRef.current = sound;
      }
      soundRef.current.setOnPlaybackStatusUpdate((status) => {
        if (!status.isLoaded) return;
        setPlaybackPos(status.positionMillis / 1000);
        setPlaybackTotal((status.durationMillis || duration * 1000) / 1000);
        if (status.didJustFinish) {
          setIsPlaying(false);
          setPlaybackPos(0);
          soundRef.current?.setPositionAsync(0);
        }
      });
      await soundRef.current.playAsync();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  }

  async function handleSend() {
    if (!recordedUri) return;
    setState('sending');
    if (soundRef.current) {
      await soundRef.current.stopAsync().catch(() => {});
      await soundRef.current.unloadAsync().catch(() => {});
      soundRef.current = null;
    }
    await onSend(recordedUri, duration);
    setState('idle');
  }

  function handleCancel() {
    if (timerRef.current) clearInterval(timerRef.current);
    stopPulse();
    recordingRef.current?.stopAndUnloadAsync().catch(() => {});
    recordingRef.current = null;
    soundRef.current?.stopAsync().catch(() => {});
    soundRef.current = null;
    Audio.setAudioModeAsync({ allowsRecordingIOS: false }).catch(() => {});
    setState('idle');
    setDuration(0);
    setRecordedUri(null);
    setPlaybackPos(0);
    setIsPlaying(false);
    onCancel();
  }

  function fmt(sec: number) {
    const m = Math.floor(sec / 60).toString().padStart(2, '0');
    const s = Math.floor(sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  if (state === 'idle' || state === 'requesting') {
    return (
      <View style={[styles.bar, { backgroundColor: colors.card, borderTopColor: colors.border }]}>
        <Pressable onPress={handleCancel} style={styles.cancelBtn} hitSlop={8}>
          <Feather name="x" size={20} color={colors.mutedForeground} />
        </Pressable>
        <Text style={[styles.hint, { color: colors.mutedForeground }]}>
          {state === 'requesting' ? 'جاري طلب الإذن...' : 'اضغط لبدء التسجيل الصوتي'}
        </Text>
        <Pressable
          onPress={startRecording}
          disabled={state === 'requesting'}
          style={({ pressed }) => [styles.micBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.8 : 1 }]}
        >
          <Feather name="mic" size={24} color="#fff" />
        </Pressable>
      </View>
    );
  }

  if (state === 'recording') {
    return (
      <View style={[styles.bar, { backgroundColor: '#FEE2E2', borderTopColor: '#FCA5A5' }]}>
        <Pressable onPress={handleCancel} style={[styles.cancelBtn, styles.trashBtn]}>
          <Feather name="trash-2" size={18} color="#DC2626" />
          <Text style={[styles.cancelText, { color: '#DC2626' }]}>إلغاء</Text>
        </Pressable>
        <View style={styles.recInfo}>
          <View style={styles.recDot} />
          <Text style={[styles.durationText, { color: '#DC2626' }]}>{fmt(duration)}</Text>
          <Text style={[styles.recLabel, { color: '#DC2626' }]}>يسجّل</Text>
        </View>
        <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
          <Pressable
            onPress={stopRecording}
            style={[styles.micBtn, { backgroundColor: '#DC2626' }]}
          >
            <Feather name="stop-circle" size={22} color="#fff" />
          </Pressable>
        </Animated.View>
      </View>
    );
  }

  const progress = playbackTotal > 0 ? Math.min(playbackPos / playbackTotal, 1) : 0;

  return (
    <View style={[styles.bar, { backgroundColor: colors.card, borderTopColor: colors.border }]}>
      <Pressable onPress={handleCancel} style={styles.cancelBtn} hitSlop={8}>
        <Feather name="trash-2" size={18} color="#EF4444" />
      </Pressable>

      <Pressable onPress={togglePlayback} style={[styles.playBtn, { backgroundColor: colors.primary }]}>
        <Feather name={isPlaying ? 'pause' : 'play'} size={17} color="#fff" />
      </Pressable>

      <View style={styles.waveRow}>
        <View style={[styles.track, { backgroundColor: colors.border }]}>
          <View style={[styles.fill, { width: `${progress * 100}%`, backgroundColor: colors.primary }]} />
        </View>
        <Text style={[styles.posText, { color: colors.mutedForeground }]}>
          {isPlaying ? fmt(playbackPos) : fmt(duration)}
        </Text>
      </View>

      <Pressable
        onPress={handleSend}
        disabled={state === 'sending'}
        style={({ pressed }) => [styles.sendBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.8 : 1 }]}
      >
        {state === 'sending'
          ? <Text style={{ fontSize: 16 }}>⏳</Text>
          : <Feather name="send" size={19} color="#fff" />
        }
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderTopWidth: 1,
    gap: 8,
    minHeight: 62,
  },
  hint: { flex: 1, fontSize: 13, fontFamily: 'Cairo_400Regular', textAlign: 'center' },
  micBtn: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
  cancelBtn: { alignItems: 'center', justifyContent: 'center', padding: 4 },
  trashBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cancelText: { fontSize: 12, fontFamily: 'Cairo_600SemiBold' },
  recInfo: { flex: 1, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 6 },
  recDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#DC2626' },
  recLabel: { fontSize: 13, fontFamily: 'Cairo_400Regular' },
  durationText: { fontSize: 18, fontFamily: 'Cairo_700Bold', minWidth: 50, textAlign: 'center' },
  playBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  waveRow: { flex: 1, gap: 4 },
  track: { height: 4, borderRadius: 2, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 2 },
  posText: { fontSize: 11, fontFamily: 'Cairo_400Regular', textAlign: 'right' },
  sendBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
