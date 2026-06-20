import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface AvatarProps {
  uri?: string | null;
  name?: string;
  size?: number;
  bg?: string;
  fallbackIcon?: keyof typeof Feather.glyphMap;
  borderColor?: string;
  borderWidth?: number;
}

/**
 * Reusable avatar: shows the profile photo when a uri is provided, otherwise
 * falls back to the person's initials (or an icon) on a colored circle.
 */
export function Avatar({
  uri,
  name,
  size = 44,
  bg = '#1A6B3C',
  fallbackIcon,
  borderColor,
  borderWidth = 0,
}: AvatarProps) {
  const radius = size / 2;
  const border = borderColor ? { borderColor, borderWidth } : null;

  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={[{ width: size, height: size, borderRadius: radius }, border]}
        contentFit="cover"
        transition={150}
      />
    );
  }

  const initials = name
    ? name.split(' ').slice(0, 2).map(n => n[0]).join('')
    : '';

  return (
    <View style={[styles.fallback, { width: size, height: size, borderRadius: radius, backgroundColor: bg }, border]}>
      {initials ? (
        <Text style={[styles.initials, { fontSize: Math.round(size * 0.4) }]}>{initials}</Text>
      ) : (
        <Feather name={fallbackIcon || 'user'} size={Math.round(size * 0.5)} color="#fff" />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: { alignItems: 'center', justifyContent: 'center', flexShrink: 0, overflow: 'hidden' },
  initials: { color: '#fff', fontFamily: 'Cairo_700Bold' },
});
