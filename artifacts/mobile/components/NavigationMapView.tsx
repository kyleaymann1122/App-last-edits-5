import { Feather } from '@expo/vector-icons';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useColors } from '@/hooks/useColors';

interface Props {
  customerLat: number;
  customerLng: number;
  workerLat?: number;
  workerLng?: number;
  distance?: number;
  customerName: string;
}

export default function NavigationMapView({ customerLat, customerLng, distance, customerName }: Props) {
  const colors = useColors();
  return (
    <View style={[styles.container, { backgroundColor: colors.muted }]}>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.iconCircle, { backgroundColor: colors.primary + '20' }]}>
          <Feather name="navigation" size={40} color={colors.primary} />
        </View>
        <Text style={[styles.title, { color: colors.foreground }]}>موقع العميل</Text>
        <Text style={[styles.sub, { color: colors.mutedForeground }]}>{customerName}</Text>
        {distance !== undefined && (
          <Text style={[styles.distance, { color: colors.primary }]}>
            {distance < 1 ? `${Math.round(distance * 1000)} متر` : `${distance.toFixed(1)} كم`}
          </Text>
        )}
        <Pressable
          style={[styles.mapsBtn, { backgroundColor: colors.primary }]}
          onPress={() => {
            Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${customerLat},${customerLng}`);
          }}
        >
          <Feather name="external-link" size={16} color="#fff" />
          <Text style={styles.mapsBtnText}>افتح في خرائط جوجل</Text>
        </Pressable>
        <Text style={[styles.webNote, { color: colors.mutedForeground }]}>
          الخريطة التفاعلية متاحة على التطبيق المحمول
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: {
    borderRadius: 20, padding: 24, gap: 12, alignItems: 'center',
    borderWidth: 1, maxWidth: 360, width: '100%',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 12, elevation: 4,
  },
  iconCircle: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 18, fontFamily: 'Cairo_700Bold', textAlign: 'center' },
  sub: { fontSize: 14, fontFamily: 'Cairo_400Regular', textAlign: 'center' },
  distance: { fontSize: 17, fontFamily: 'Cairo_700Bold', textAlign: 'center' },
  mapsBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingVertical: 12, paddingHorizontal: 20, borderRadius: 12, marginTop: 4,
  },
  mapsBtnText: { color: '#fff', fontFamily: 'Cairo_700Bold', fontSize: 14 },
  webNote: { fontSize: 11, fontFamily: 'Cairo_400Regular', textAlign: 'center' },
});
