import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Review } from '@/context/AppContext';
import { useColors } from '@/hooks/useColors';
import { RatingStars } from './RatingStars';

interface ReviewItemProps {
  review: Review;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function ReviewItem({ review }: ReviewItemProps) {
  const colors = useColors();
  const initials = review.customerName.split(' ').slice(0, 2).map(n => n[0]).join('');

  return (
    <View style={[styles.container, { borderBottomColor: colors.border }]}>
      <View style={styles.header}>
        <Text style={[styles.date, { color: colors.mutedForeground }]}>{formatDate(review.createdAt)}</Text>
        <View style={styles.headerRight}>
          <RatingStars rating={review.rating} size={13} />
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            <Text style={styles.initials}>{initials}</Text>
          </View>
          <Text style={[styles.name, { color: colors.foreground }]}>{review.customerName}</Text>
        </View>
      </View>
      <Text style={[styles.comment, { color: colors.foreground }]}>{review.comment}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    gap: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerRight: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: '#fff',
    fontSize: 12,
    fontFamily: 'Cairo_700Bold',
  },
  name: {
    fontSize: 13,
    fontFamily: 'Cairo_600SemiBold',
    textAlign: 'right',
  },
  date: {
    fontSize: 11,
    fontFamily: 'Cairo_400Regular',
  },
  comment: {
    fontSize: 13,
    fontFamily: 'Cairo_400Regular',
    textAlign: 'right',
    lineHeight: 20,
  },
});
