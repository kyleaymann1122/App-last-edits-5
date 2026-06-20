import { AntDesign } from '@expo/vector-icons';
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
        const filled = i < Math.round(rating);
        return (
          <AntDesign
            key={i}
            name={filled ? 'star' : 'staro'}
            size={size}
            color={filled ? '#F59E0B' : '#D1D5DB'}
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
