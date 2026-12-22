import { Alert, Linking, RefreshControl, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Check, Clock3, MapPin, MessageCircle, Phone, Store as StoreIcon } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { Order, OrderStatus } from '@/api/types';
import { Button, Card, Loading, Row, Screen, Text, TopAppBar } from '@/components/ui';
import { colors, radius } from '@/theme';
import { money } from '@/utils/format';

const STEPS = ['Đã đặt', 'Cửa hàng xác nhận', 'Sẵn sàng để nhận', 'Đã nhận'];
const STATUS_INDEX: Partial<Record<OrderStatus, number>> = { pending: 0, ready: 2, completed: 3 };

export default function OrderDetail() {
  const { orderId } = useLocalSearchParams<{ orderId?: string }>();
  const id = typeof orderId === 'string' ? orderId : '';
  const orderQuery = useQuery({
    queryKey: ['buyer-order', id],
    queryFn: async () => (await api.get<Order>(`/orders/${id}`)).data,
    enabled: !!id,
  });
  const order = orderQuery.data;
  const currentStep = order ? STATUS_INDEX[order.status] ?? -1 : -1;

  const callStore = async () => {
    if (!order?.store?.phone) return;
    try {
      await Linking.openURL(`tel:${order.store.phone}`);
    } catch (error) {
      Alert.alert('Không thể gọi cửa hàng', errorMessage(error));
    }
  };

  return (
    <Screen
      scroll
      header={<TopAppBar title="Chi tiết đơn hàng" onBack={() => router.back()} />}
      refreshControl={<RefreshControl refreshing={orderQuery.isRefetching} onRefresh={() => void orderQuery.refetch()} tintColor={colors.primary500} />}
      contentStyle={{ paddingTop: 8, paddingBottom: 24, gap: 16 }}
      footer={order ? (
        <View style={{ gap: 8, borderTopWidth: 1, borderTopColor: colors.border, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8, backgroundColor: colors.bg }}>
          {order.status === 'pending' || order.status === 'ready' ? (
            <>
              <Button label="Xem mã QR nhận hàng" onPress={() => router.push({ pathname: '/buyer/order-qr', params: { orderId: id } })} />
              <Button label="Hủy đơn hàng" variant="danger" size="S" onPress={() => router.push({ pathname: '/buyer/order-cancel', params: { orderId: id } })} />
            </>
          ) : order.status === 'completed' && !order.reviewed ? (
            <Button label="Đánh giá đơn hàng" onPress={() => router.push({ pathname: '/buyer/order-review', params: { orderId: id } })} />
          ) : null}
        </View>
      ) : undefined}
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
          <Card style={{ gap: 14 }}>
            <Row between>
              <Text variant="h3">Trạng thái đơn</Text>
              <Text variant="captionMedium" color={order.status === 'cancelled' ? colors.error : colors.primary700}>
                {order.status === 'cancelled' ? 'Đã hủy' : order.status === 'completed' ? 'Đã nhận' : order.status === 'ready' ? 'Sẵn sàng nhận' : 'Đang xác nhận'}
              </Text>
            </Row>
            {order.status === 'cancelled' ? (
              <Text variant="bodyS" color={colors.textSecondary}>Đơn hàng đã được hủy{order.cancelReason ? `: ${order.cancelReason}` : '.'}</Text>
            ) : (
              <View style={{ gap: 0 }}>
                {STEPS.map((step, index) => {
                  const done = index <= currentStep;
                  return (
                    <Row key={step} gap={10} style={{ minHeight: 43, alignItems: 'flex-start' }}>
                      <View style={{ width: 24, alignItems: 'center' }}>
                        <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: done ? colors.primary500 : colors.bg, borderWidth: 1, borderColor: done ? colors.primary500 : colors.border, alignItems: 'center', justifyContent: 'center' }}>
                          {done ? <Check size={14} color={colors.onPrimary} /> : <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.border }} />}
                        </View>
                        {index < STEPS.length - 1 ? <View style={{ position: 'absolute', top: 22, height: 21, width: 1, backgroundColor: index < currentStep ? colors.primary500 : colors.border }} /> : null}
                      </View>
                      <Text variant="bodyS" color={done ? colors.text : colors.textTertiary} style={{ paddingTop: 1 }}>{step}</Text>
                    </Row>
                  );
                })}
              </View>
            )}
          </Card>

          <Card style={{ gap: 12 }}>
            <Row gap={10}>
              <View style={{ width: 44, height: 44, borderRadius: radius.md, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center' }}>
                <StoreIcon size={22} color={colors.primary500} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="bodySMedium">{order.store?.name ?? 'Cửa hàng'}</Text>
                <Text variant="caption" color={colors.textSecondary} numberOfLines={2}>{order.store?.address ?? 'Địa chỉ cửa hàng'}</Text>
              </View>
            </Row>
            <Row gap={8}>
              <Button label="Nhắn tin" size="S" variant="secondary" icon={MessageCircle} full={false} style={{ flex: 1 }} onPress={() => router.push({ pathname: '/buyer/order-chat', params: { orderId: id } })} />
              <Button label="Gọi cửa hàng" size="S" variant="secondary" icon={Phone} full={false} style={{ flex: 1 }} onPress={() => void callStore()} disabled={!order.store?.phone} />
            </Row>
            {order.status === 'ready' ? (
              <Button label="Chỉ đường đến cửa hàng" size="S" variant="ghost" icon={MapPin} onPress={() => router.push({ pathname: '/buyer/order-directions', params: { orderId: id } })} />
            ) : null}
          </Card>

          <Card style={{ gap: 10 }}>
            <Text variant="h3">Thông tin túi</Text>
            <Row between>
              <Text variant="bodyS" color={colors.textSecondary}>{order.bag?.title ?? 'Túi bất ngờ'} × {order.qty}</Text>
              <Text variant="bodySMedium">{money(order.subtotal)}</Text>
            </Row>
            {order.discount > 0 ? (
              <Row between>
                <Text variant="bodyS" color={colors.textSecondary}>Voucher đã áp dụng</Text>
                <Text variant="bodySMedium" color={colors.primary700}>−{money(order.discount)}</Text>
              </Row>
            ) : null}
            <View style={{ height: 1, backgroundColor: colors.border }} />
            <Row between>
              <Text variant="bodySMedium">Tổng thanh toán</Text>
              <Text variant="h3" color={colors.primary700}>{money(order.total)}</Text>
            </Row>
            <Row between>
              <Text variant="caption" color={colors.textSecondary}>Thanh toán</Text>
              <Text variant="captionMedium">{order.paymentMethod === 'cash' ? 'Tiền mặt khi nhận' : order.paymentMethod ?? 'Tiền mặt khi nhận'}</Text>
            </Row>
            <Row between>
              <Text variant="caption" color={colors.textSecondary}>Khung giờ nhận</Text>
              <Row gap={5}><Clock3 size={14} color={colors.textSecondary} /><Text variant="captionMedium">{order.pickupSlot ?? 'Theo cửa hàng'}</Text></Row>
            </Row>
            <Row between>
              <Text variant="caption" color={colors.textSecondary}>Mã đơn hàng</Text>
              <Text variant="captionMedium">#{order.code}</Text>
            </Row>
          </Card>

          <Button label="Báo cáo vấn đề" variant="ghost" size="S" icon={ArrowRight} onPress={() => router.push({ pathname: '/buyer/order-report', params: { orderId: id } })} />
          {order.status === 'completed' && order.reviewed ? <Text variant="caption" color={colors.primary700} center>Đơn hàng này đã được đánh giá.</Text> : null}
        </>
      ) : null}
    </Screen>
  );
}
