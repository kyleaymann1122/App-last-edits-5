import React from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_DEFAULT } from 'react-native-maps';
import { useColors } from '@/hooks/useColors';

interface Props {
  customerLat: number;
  customerLng: number;
  workerLat?: number;
  workerLng?: number;
  distance?: number;
  customerName: string;
}

export default function NavigationMapView({ customerLat, customerLng, workerLat, workerLng, customerName }: Props) {
  const colors = useColors();

  const midLat = workerLat != null ? (customerLat + workerLat) / 2 : customerLat;
  const midLng = workerLng != null ? (customerLng + workerLng) / 2 : customerLng;
  const latDelta = workerLat != null ? Math.abs(customerLat - workerLat) * 2.8 + 0.015 : 0.06;
  const lngDelta = workerLng != null ? Math.abs(customerLng - workerLng) * 2.8 + 0.015 : 0.06;

  return (
    <View style={styles.container}>
      <MapView
        style={StyleSheet.absoluteFill}
        provider={PROVIDER_DEFAULT}
        initialRegion={{
          latitude: midLat,
          longitude: midLng,
          latitudeDelta: Math.max(latDelta, 0.025),
          longitudeDelta: Math.max(lngDelta, 0.025),
        }}
        showsUserLocation
        showsMyLocationButton={false}
      >
        <Marker
          coordinate={{ latitude: customerLat, longitude: customerLng }}
          title={customerName}
          description="موقع العميل"
          pinColor={colors.primary}
        />
        {workerLat != null && workerLng != null && (
          <>
            <Marker
              coordinate={{ latitude: workerLat, longitude: workerLng }}
              title="موقعك الحالي"
              pinColor="#3B82F6"
            />
            <Polyline
              coordinates={[
                { latitude: workerLat, longitude: workerLng },
                { latitude: customerLat, longitude: customerLng },
              ]}
              strokeColor={colors.primary}
              strokeWidth={3}
              lineDashPattern={[12, 6]}
            />
          </>
        )}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});
