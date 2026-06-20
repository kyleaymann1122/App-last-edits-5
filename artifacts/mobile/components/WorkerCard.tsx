import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Worker, useApp } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { Avatar } from './Avatar';
import { RatingStars } from './RatingStars';

interface WorkerCardProps {
  worker: Worker;
}

export function WorkerCard({ worker }: WorkerCardProps) {
  const colors = useColors();
  const { getWorkerAvatarUri } = useApp();

  function handlePress() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(`/worker/${worker.id}`);
  }

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          opacity: pressed ? 0.9 : 1,
        },
      ]}
    >
      <View style={styles.row}>
        <View style={styles.info}>
          <View style={styles.nameRow}>
            <Text style={[styles.name, { color: colors.foreground }]}>{worker.name}</Text>
            {worker.verified && (
              <View style={[styles.badge, { backgroundColor: colors.primary + '18' }]}>
                <Feather name="check-circle" size={12} color={colors.primary} />
                <Text style={[styles.badgeText, { color: colors.primary }]}>موثق</Text>
              </View>
            )}
          </View>

          <View style={styles.metaRow}>
            <Feather name="briefcase" size={12} color={colors.mutedForeground} />
            <Text style={[styles.meta, { color: colors.mutedForeground }]}>
              {worker.serviceName}  •  {worker.experience} سنة خبرة
            </Text>
          </View>

          <View style={styles.metaRow}>
            <Feather name="map-pin" size={12} color={colors.mutedForeground} />
            <Text style={[styles.meta, { color: colors.mutedForeground }]} numberOfLines={1}>
              {worker.areas.slice(0, 2).join('، ')}
              {worker.areas.length > 2 ? ` +${worker.areas.length - 2}` : ''}
            </Text>
          </View>

          <View style={styles.bottomRow}>
            <RatingStars rating={worker.rating} size={13} />
            <Text style={[styles.rating, { color: colors.foreground }]}>{worker.rating.toFixed(1)}</Text>
            <Text style={[styles.reviews, { color: colors.mutedForeground }]}>({worker.reviewCount})</Text>
            <View style={styles.spacer} />
            <Text style={[styles.price, { color: colors.primary }]}>
              {worker.priceMin}–{worker.priceMax} جنيه
            </Text>
          </View>
        </View>

        <View style={styles.avatar}>
          <Avatar uri={getWorkerAvatarUri(worker)} name={worker.name} size={52} bg={colors.primary} />
          <View style={[styles.offlineDot, { backgroundColor: worker.isSubscribed ? '#22C55E' : '#9CA3AF' }]} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row-reverse',
    gap: 12,
    alignItems: 'flex-start',
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    position: 'relative',
  },
  initials: {
    color: '#fff',
    fontSize: 18,
    fontFamily: 'Cairo_700Bold',
  },
  offlineDot: {
    position: 'absolute',
    bottom: 1,
    left: 1,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#fff',
  },
  info: {
    flex: 1,
    gap: 4,
  },
  nameRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 6,
  },
  name: {
    fontSize: 15,
    fontFamily: 'Cairo_700Bold',
    textAlign: 'right',
  },
  badge: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 10,
    fontFamily: 'Cairo_600SemiBold',
  },
  metaRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 4,
  },
  meta: {
    fontSize: 12,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'right',
  },
  bottomRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  rating: {
    fontSize: 13,
    fontFamily: 'Cairo_600SemiBold',
  },
  reviews: {
    fontSize: 12,
    fontFamily: 'Cairo_400Regular',
  },
  spacer: { flex: 1 },
  price: {
    fontSize: 12,
    fontFamily: 'Cairo_600SemiBold',
  },
});
