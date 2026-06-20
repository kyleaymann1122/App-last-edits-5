import { Feather } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { useLanguage } from '@/context/LanguageContext';
import { useColors } from '@/hooks/useColors';

export default function MapViewScreen() {
  const colors = useColors();
  const { isRTL } = useLanguage();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.iconCircle, { backgroundColor: colors.primary + '15' }]}>
        <Feather name="map" size={56} color={colors.primary} />
      </View>
      <Text style={[styles.title, { color: colors.foreground }]}>
        {isRTL ? 'الخريطة متاحة على التطبيق' : 'Map available on the app'}
      </Text>
      <Text style={[styles.sub, { color: colors.mutedForeground }]}>
        {isRTL
          ? 'افتح التطبيق على موبايلك وشوف الحرفيين القريبين منك على الخريطة'
          : 'Open the app on your phone to see nearby workers on the map'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20, padding: 32 },
  iconCircle: { width: 100, height: 100, borderRadius: 50, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 20, fontFamily: 'Cairo_700Bold', textAlign: 'center' },
  sub: { fontSize: 14, fontFamily: 'Cairo_400Regular', textAlign: 'center', lineHeight: 24 },
});
