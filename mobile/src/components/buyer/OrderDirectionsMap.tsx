import { View } from 'react-native';
import { MapPin } from 'lucide-react-native';
import { Text } from '@/components/ui';
import { colors, radius } from '@/theme';

export type OrderDirectionsMapProps = {
  latitude: number;
  longitude: number;
  origin: { lat: number; lng: number };
  storeName: string;
};

export default function OrderDirectionsMap({ storeName }: OrderDirectionsMapProps) {
  return (
    <View style={{ height: 240, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.primary50, justifyContent: 'center', alignItems: 'center' }}>
      <View style={{ position: 'absolute', width: '130%', height: 24, backgroundColor: colors.surface, transform: [{ rotate: '-22deg' }] }} />
      <View style={{ position: 'absolute', width: 20, height: '140%', backgroundColor: colors.surface, transform: [{ rotate: '29deg' }] }} />
      <View style={{ position: 'absolute', width: '120%', height: 13, backgroundColor: colors.primary50, transform: [{ rotate: '47deg' }] }} />
      <View style={{ width: 48, height: 48, borderRadius: radius.pill, backgroundColor: colors.primary500, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: colors.surface }}>
        <MapPin size={22} color={colors.onPrimary} />
      </View>
      <View style={{ position: 'absolute', bottom: 14, left: 14, right: 14, backgroundColor: colors.surface, padding: 10, borderRadius: radius.md }}>
        <Text variant="captionMedium" numberOfLines={1}>{storeName}</Text>
        <Text variant="caption" color={colors.textSecondary}>Bản đồ minh họa · mở ứng dụng bản đồ để xem tuyến đường</Text>
      </View>
    </View>
  );
}
