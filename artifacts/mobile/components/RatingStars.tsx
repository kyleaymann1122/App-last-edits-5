import { Feather } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, View } from 'react-native';

interface RatingStarsProps {
  rating: number;
  size?: number;
  max?: number;
}

export function RatingStars({ rating, size = 14, max = 5 }: RatingStarsProps) {
  return (
    <View style={styles.row}>
      {Array.from({ length: max }).map((_, i) => {
        const filled = i < Math.floor(rating);
        const half = !filled && i < rating;
        return (
          <Feather
            key={i}
            name={filled ? 'star' : half ? 'star' : 'star'}
            size={size}
            color={filled || half ? '#F59E0B' : '#D1D5DB'}
            style={{ opacity: half ? 0.6 : 1 }}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row-reverse',
    gap: 1,
    alignItems: 'center',
  },
});
