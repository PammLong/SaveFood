import { useEffect, useState } from 'react';
import { Pressable, RefreshControl, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import QRCode from 'react-native-qrcode-svg';
import { ArrowLeft, CheckCircle2, Clock3, MapPin } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { Order } from '@/api/types';
import { Button, Card, Loading, Screen, Text } from '@/components/ui';
import { colors, radius } from '@/theme';
import { orderQrValue, pickupCodeLabel, pickupStartsAt } from '@/utils/orders';

function formatCountdown(seconds: number) {
  const safe = Math.max(0, seconds);
  return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
}

export default function OrderQr() {
  const { orderId } = useLocalSearchParams<{ orderId?: string }>();
  const id = typeof orderId === 'string' ? orderId : '';
  const queryClient = useQueryClient();
  const [now, setNow] = useState(Date.now());
  const orderQuery = useQuery({
    queryKey: ['buyer-order', id],
    queryFn: async () => (await api.get<Order>(`/orders/${id}`)).data,
    enabled: !!id,
  });
  const order = orderQuery.data;
  const pickupAt = pickupStartsAt(order?.pickupSlot);
  const secondsRemaining = pickupAt ? Math.floor((pickupAt.getTime() - now) / 1000) : undefined;
  const completeMutation = useMutation({
    mutationFn: async () => (await api.post<Order>(`/orders/${id}/complete`)).data,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['buyer-orders'] }),
        queryClient.invalidateQueries({ queryKey: ['buyer-order', id] }),
        queryClient.invalidateQueries({ queryKey: ['buyer-impact'] }),
        queryClient.invalidateQueries({ queryKey: ['impact-badges'] }),
        queryClient.invalidateQueries({ queryKey: ['impact-challenges'] }),
        queryClient.invalidateQueries({ queryKey: ['bags'] }),
      ]);
      router.replace({ pathname: '/buyer/order-complete', params: { orderId: id } });
    },
  });

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <Screen
      bg={colors.primary500}
      header={
        <View style={{ height: 56, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Quay lại" hitSlop={8} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
            <ArrowLeft size={24} color={colors.onPrimary} />
          </Pressable>
          <Text variant="h3" color={colors.onPrimary} style={{ flex: 1, textAlign: 'center' }}>Mã QR nhận túi</Text>
          <View style={{ width: 40 }} />
        </View>
      }
      scroll
      contentStyle={{ paddingTop: 12, paddingBottom: 24, gap: 16 }}
      refreshControl={<RefreshControl refreshing={orderQuery.isRefetching} onRefresh={() => void orderQuery.refetch()} tintColor={colors.onPrimary} />}
    >
      {orderQuery.isLoading ? <Loading style={{ minHeight: 240 }} /> : null}
      {orderQuery.isError ? (
        <Card style={{ gap: 10, alignItems: 'center' }}>
          <Text color={colors.error} center>{errorMessage(orderQuery.error)}</Text>
          <Button label="Thử lại" size="S" onPress={() => orderQuery.refetch()} />
        </Card>
      ) : null}
      {order ? (
        <>
          {order.status === 'cancelled' ? (
            <Card style={{ alignItems: 'center', gap: 8 }}>
              <Text variant="h3" center>Đơn hàng đã hủy</Text>
              <Text variant="bodyS" color={colors.textSecondary} center>Mã QR này không còn hiệu lực.</Text>
            </Card>
          ) : (
            <>
          <View style={{ alignItems: 'center', gap: 6 }}>
            <Text variant="h2" color={colors.onPrimary} center>Đưa mã này cho cửa hàng</Text>
            <Text variant="bodyS" color={colors.onPrimary} center>Nhân viên sẽ quét mã để xác nhận nhận túi.</Text>
          </View>
          <Card style={{ alignItems: 'center', gap: 16, paddingVertical: 22, borderRadius: radius.xl }}>
            <QRCode value={orderQrValue(order)} size={224} color={colors.text} backgroundColor={colors.surface} />
            <Text variant="h3" center>{pickupCodeLabel(order)}</Text>
            <Text variant="caption" color={colors.textSecondary} center>Đơn #{order.code} · {order.store?.name ?? 'FoodSave'}</Text>
          </Card>
          <View style={{ alignSelf: 'center', flexDirection: 'row', gap: 8, alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, borderRadius: radius.pill, backgroundColor: colors.primary700 }}>
            <Clock3 size={17} color={colors.onPrimary} />
            <Text variant="bodySMedium" color={colors.onPrimary}>
              {secondsRemaining === undefined ? `Khung giờ: ${order.pickupSlot ?? 'đang cập nhật'}` : secondsRemaining > 0 ? `Bắt đầu nhận sau ${formatCountdown(secondsRemaining)}` : 'Đã đến khung giờ nhận'}
            </Text>
          </View>
          <Button label="Chỉ đường đến cửa hàng" variant="secondary" icon={MapPin} onPress={() => router.push({ pathname: '/buyer/order-directions', params: { orderId: id } })} />
          {order.status === 'pending' || order.status === 'ready' ? (
            <Button
              label="Xác nhận đã nhận túi (demo)"
              variant="secondary"
              size="S"
              icon={CheckCircle2}
              loading={completeMutation.isPending}
              onPress={() => completeMutation.mutate()}
              style={{ borderColor: colors.onPrimary, alignSelf: 'center' }}
            />
          ) : order.status === 'completed' ? (
            <Button label="Xem xác nhận nhận túi" variant="ghost" size="S" onPress={() => router.replace({ pathname: '/buyer/order-complete', params: { orderId: id } })} />
          ) : null}
          {completeMutation.isError ? <Text variant="caption" color={colors.onPrimary} center>{errorMessage(completeMutation.error)}</Text> : null}
          <Text variant="caption" color={colors.onPrimary} center>Không chia sẻ ảnh chụp mã QR với người khác.</Text>
            </>
          )}
        </>
      ) : null}
    </Screen>
  );
}
