import MapView, { Marker, Polyline } from 'react-native-maps';
import { colors, radius } from '@/theme';
import type { OrderDirectionsMapProps } from './OrderDirectionsMap';

export default function OrderDirectionsMap({ latitude, longitude, origin }: OrderDirectionsMapProps) {
  return (
    <MapView
      style={{ height: 310, borderRadius: radius.lg, overflow: 'hidden' }}
      initialRegion={{ latitude: (latitude + origin.lat) / 2, longitude: (longitude + origin.lng) / 2, latitudeDelta: 0.025, longitudeDelta: 0.025 }}
      showsUserLocation
    >
      <Marker coordinate={{ latitude, longitude }} title="Cửa hàng nhận túi" pinColor={colors.primary500} />
      <Polyline coordinates={[{ latitude: origin.lat, longitude: origin.lng }, { latitude, longitude }]} strokeColor={colors.primary500} strokeWidth={4} />
    </MapView>
  );
}
