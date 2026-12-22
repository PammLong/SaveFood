import { View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Check, Leaf, Sparkles } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { Order } from '@/api/types';
import { Button, Card, Loading, Screen, Text } from '@/components/ui';
import { colors, radius } from '@/theme';
import { money, num } from '@/utils/format';

const CO2_PER_KG = 2.5;

export default function OrderComplete() {
  const { orderId } = useLocalSearchParams<{ orderId?: string }>();
  const id = typeof orderId === 'string' ? orderId : '';
  const orderQuery = useQuery({
    queryKey: ['buyer-order', id],
    queryFn: async () => (await api.get<Order>(`/orders/${id}`)).data,
    enabled: !!id,
  });
  const order = orderQuery.data;
  const kgSaved = (order?.bag?.weightKg ?? 1) * (order?.qty ?? 0);
  const points = order ? Math.max(10, Math.floor(order.total / 1000)) : 0;

  return (
    <Screen padded={false} contentStyle={{ flex: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 24, gap: 18 }}>
      {orderQuery.isLoading ? <Loading style={{ minHeight: 220 }} /> : null}
      {orderQuery.isError ? (
        <Card style={{ alignItems: 'center', gap: 12 }}>
          <Text variant="h3" center>Không tải được thông tin đơn</Text>
          <Text variant="caption" color={colors.error} center>{errorMessage(orderQuery.error)}</Text>
          <Button label="Thử lại" size="S" onPress={() => orderQuery.refetch()} />
        </Card>
      ) : null}
      {order ? (
        <>
          <View style={{ alignItems: 'center', gap: 12 }}>
            <View style={{ width: 96, height: 96, borderRadius: radius.pill, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: 66, height: 66, borderRadius: radius.pill, backgroundColor: colors.primary500, alignItems: 'center', justifyContent: 'center' }}>
                <Check size={36} color={colors.onPrimary} strokeWidth={3} />
              </View>
            </View>
            <Text variant="h1" center>Nhận túi thành công!</Text>
            <Text variant="bodyS" color={colors.textSecondary} center>
              Cảm ơn bạn đã cùng {order.store?.name ?? 'FoodSave'} giải cứu thực phẩm.
            </Text>
          </View>

          <Card style={{ gap: 14 }}>
            <Text variant="caption" color={colors.textSecondary} center>MÃ ĐƠN HÀNG</Text>
            <Text variant="h2" color={colors.primary700} center>#{order.code}</Text>
            <View style={{ height: 1, backgroundColor: colors.border }} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
              <View style={{ alignItems: 'center', gap: 4 }}>
                <Sparkles size={21} color={colors.accent500} />
                <Text variant="h3" color={colors.primary700}>+{points} điểm</Text>
                <Text variant="caption" color={colors.textSecondary}>Điểm thưởng</Text>
              </View>
              <View style={{ width: 1, backgroundColor: colors.border }} />
              <View style={{ alignItems: 'center', gap: 4 }}>
                <Leaf size={21} color={colors.primary500} />
                <Text variant="h3" color={colors.primary700}>{num(kgSaved)} kg</Text>
                <Text variant="caption" color={colors.textSecondary}>Thực phẩm cứu</Text>
              </View>
            </View>
            <Text variant="caption" color={colors.textSecondary} center>
              Ước tính giảm {num(kgSaved * CO2_PER_KG)} kg CO₂ phát thải.
            </Text>
            <View style={{ height: 1, backgroundColor: colors.border }} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text variant="bodyS" color={colors.textSecondary}>Giá trị đơn hàng</Text>
              <Text variant="bodySMedium">{money(order.total)}</Text>
            </View>
          </Card>

          <Button label={order.reviewed ? 'Đánh giá đã gửi' : 'Đánh giá đơn hàng'} disabled={order.reviewed} onPress={() => router.push({ pathname: '/buyer/order-review', params: { orderId: id } })} />
          <Button label="Về trang chủ" variant="secondary" onPress={() => router.replace('/buyer/home')} />
        </>
      ) : null}
    </Screen>
  );
}
