import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useColors } from '@/hooks/useColors';

interface ServiceCardProps {
  id: string;
  name: string;
  icon: string;
  color: string;
  selected?: boolean;
  onPress: () => void;
}

export function ServiceCard({ name, icon, color, selected, onPress }: ServiceCardProps) {
  const colors = useColors();

  function handlePress() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  }

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: selected ? color : colors.card,
          borderColor: selected ? color : colors.border,
          opacity: pressed ? 0.85 : 1,
          transform: [{ scale: pressed ? 0.96 : 1 }],
        },
      ]}
    >
      <View style={[styles.iconWrap, { backgroundColor: selected ? 'rgba(255,255,255,0.25)' : color + '18' }]}>
        <Feather name={icon as any} size={22} color={selected ? '#fff' : color} />
      </View>
      <Text style={[styles.label, { color: selected ? '#fff' : colors.foreground }]} numberOfLines={1}>
        {name}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 80,
    maxWidth: 100,
    aspectRatio: 0.9,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 10,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 12,
    fontFamily: 'Cairo_600SemiBold',
    textAlign: 'center',
  },
});
