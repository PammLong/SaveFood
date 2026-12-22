import { useMemo, useState } from 'react';
import { Alert, Linking, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Bike, CarFront, Footprints, Navigation } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { Order } from '@/api/types';
import { Button, Card, Chip, Loading, Row, Screen, Text, TopAppBar } from '@/components/ui';
import OrderDirectionsMap from '@/components/buyer/OrderDirectionsMap';
import { useLocation } from '@/context/location';
import { colors, radius } from '@/theme';
import { distanceBetween } from '@/utils/orders';
import { num } from '@/utils/format';

type TravelMode = 'walking' | 'scooter' | 'driving';
const MODES: { id: TravelMode; label: string; speed: number; icon: typeof Footprints }[] = [
  { id: 'walking', label: 'Đi bộ', speed: 5, icon: Footprints },
  { id: 'scooter', label: 'Xe máy', speed: 22, icon: Bike },
  { id: 'driving', label: 'Ô tô', speed: 25, icon: CarFront },
];

export default function OrderDirections() {
  const { orderId } = useLocalSearchParams<{ orderId?: string }>();
  const id = typeof orderId === 'string' ? orderId : '';
  const { location } = useLocation();
  const [mode, setMode] = useState<TravelMode>('walking');
  const orderQuery = useQuery({
    queryKey: ['buyer-order', id],
    queryFn: async () => (await api.get<Order>(`/orders/${id}`)).data,
    enabled: !!id,
  });
  const order = orderQuery.data;
  const destination = order?.store?.location;
  const straightDistance = useMemo(() => distanceBetween(location, destination), [location, destination]);
  const routeKm = straightDistance === undefined ? undefined : straightDistance * 1.25;
  const selectedMode = MODES.find((item) => item.id === mode) ?? MODES[0];
  const duration = routeKm === undefined ? undefined : Math.max(1, Math.ceil((routeKm / selectedMode.speed) * 60));
  const destinationString = destination ? `${destination.lat},${destination.lng}` : order?.store?.address ?? '';

  const openMaps = async () => {
    if (!destinationString) return;
    const travelMode = mode === 'walking' ? 'walking' : 'driving';
    const url = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destinationString)}&travelmode=${travelMode}`;
    try {
      await Linking.openURL(url);
    } catch (error) {
      Alert.alert('Không mở được bản đồ', errorMessage(error));
    }
  };

  return (
    <Screen
      scroll
      header={<TopAppBar title="Chỉ đường" onBack={() => router.back()} />}
      contentStyle={{ paddingTop: 8, paddingBottom: 24, gap: 14 }}
    >
      {orderQuery.isLoading ? <Loading style={{ minHeight: 220 }} /> : null}
      {orderQuery.isError ? (
        <Card style={{ gap: 10, alignItems: 'center' }}>
          <Text color={colors.error} center>{errorMessage(orderQuery.error)}</Text>
          <Button label="Thử lại" size="S" onPress={() => orderQuery.refetch()} />
        </Card>
      ) : null}
      {order ? (
        <>
          {destination ? (
            <OrderDirectionsMap latitude={destination.lat} longitude={destination.lng} origin={location} storeName={order.store?.name ?? 'Cửa hàng'} />
          ) : (
            <Card style={{ alignItems: 'center', gap: 8, minHeight: 180, justifyContent: 'center' }}>
              <Text variant="h3" center>Chưa có tọa độ cửa hàng</Text>
              <Text variant="caption" color={colors.textSecondary} center>{order.store?.address ?? 'Địa chỉ chưa được cập nhật'}</Text>
            </Card>
          )}
          <Card style={{ gap: 12 }}>
            <Row between>
              <View style={{ flex: 1, gap: 3 }}>
                <Text variant="bodySMedium">{order.store?.name ?? 'Cửa hàng nhận túi'}</Text>
                <Text variant="caption" color={colors.textSecondary}>{order.store?.address ?? 'Chưa có địa chỉ cửa hàng'}</Text>
              </View>
              <Navigation size={22} color={colors.primary500} />
            </Row>
            <Row gap={8}>
              <View style={{ flex: 1, borderRadius: radius.md, backgroundColor: colors.bg, padding: 10, gap: 3 }}>
                <Text variant="caption" color={colors.textSecondary}>Khoảng cách ước tính</Text>
                <Text variant="bodySMedium">{routeKm === undefined ? 'Chưa xác định' : `${num(routeKm)} km`}</Text>
              </View>
              <View style={{ flex: 1, borderRadius: radius.md, backgroundColor: colors.bg, padding: 10, gap: 3 }}>
                <Text variant="caption" color={colors.textSecondary}>Thời gian ước tính</Text>
                <Text variant="bodySMedium">{duration === undefined ? 'Mở bản đồ' : `${duration} phút`}</Text>
              </View>
            </Row>
          </Card>
          <View style={{ gap: 10 }}>
            <Text variant="h3">Phương tiện</Text>
            <Row gap={8}>
              {MODES.map((item) => (
                <Chip key={item.id} label={item.label} icon={item.icon} selected={mode === item.id} onPress={() => setMode(item.id)} style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 8 }} />
              ))}
            </Row>
          </View>
          <Text variant="caption" color={colors.textSecondary} center>
            Thời gian và khoảng cách là ước tính đường thẳng; tuyến đường thực tế do ứng dụng bản đồ tính.
          </Text>
          <Button label="Bắt đầu chỉ đường" icon={Navigation} onPress={() => void openMaps()} disabled={!destinationString} />
        </>
      ) : null}
    </Screen>
  );
}
