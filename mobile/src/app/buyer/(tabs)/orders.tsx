import { useMemo, useState } from 'react';
import { RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Clock3, MapPin, Store as StoreIcon, Ticket } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { Order, OrderStatus, Voucher } from '@/api/types';
import { Button, Card, Chip, Loading, Row, Screen, Text } from '@/components/ui';
import { colors, radius } from '@/theme';
import { dateVN, money } from '@/utils/format';

type OrdersTab = 'upcoming' | 'completed' | 'cancelled';

const STATUS: Record<OrderStatus, { label: string; color: string; background: string }> = {
  pending: { label: 'Đang xác nhận', color: colors.warning, background: colors.warningBg },
  ready: { label: 'Sẵn sàng nhận', color: colors.primary700, background: colors.primary50 },
  completed: { label: 'Đã nhận', color: colors.success, background: colors.primary50 },
  cancelled: { label: 'Đã hủy', color: colors.textSecondary, background: colors.bg },
};

const TABS: { id: OrdersTab; label: string }[] = [
  { id: 'upcoming', label: 'Sắp nhận' },
  { id: 'completed', label: 'Đã nhận' },
  { id: 'cancelled', label: 'Đã hủy' },
];

function OrderCard({ order }: { order: Order }) {
  const status = STATUS[order.status];
  return (
    <Card style={{ padding: 14, gap: 12 }}>
      <Row gap={10}>
        <View style={{ width: 46, height: 46, borderRadius: radius.md, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center' }}>
          <StoreIcon size={22} color={colors.primary500} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="bodySMedium" numberOfLines={1}>{order.store?.name ?? 'Cửa hàng FoodSave'}</Text>
          <Text variant="caption" color={colors.textSecondary}>Đơn #{order.code} · {dateVN(order.createdAt)}</Text>
        </View>
        <View style={{ borderRadius: radius.pill, backgroundColor: status.background, paddingHorizontal: 9, paddingVertical: 5 }}>
          <Text variant="captionMedium" color={status.color}>{status.label}</Text>
        </View>
      </Row>

      <View style={{ height: 1, backgroundColor: colors.border }} />
      <View style={{ gap: 3 }}>
        <Text variant="bodySMedium" numberOfLines={1}>{order.bag?.title ?? 'Túi bất ngờ'}</Text>
        <Text variant="caption" color={colors.textSecondary}>{order.qty} túi · {order.pickupSlot ?? 'Theo giờ cửa hàng'}</Text>
      </View>
      <Row between>
        <Text variant="bodyS" color={colors.textSecondary}>Tổng thanh toán</Text>
        <Text variant="h3" color={colors.primary700}>{money(order.total)}</Text>
      </Row>
      <Row gap={8}>
        <Button
          label="Chi tiết"
          size="S"
          variant="secondary"
          full={false}
          style={{ flex: 1 }}
          onPress={() => router.push({ pathname: '/buyer/order-detail', params: { orderId: order._id } })}
        />
        {order.status === 'pending' || order.status === 'ready' ? (
          <Button
            label="Xem mã QR"
            size="S"
            style={{ flex: 1 }}
            onPress={() => router.push({ pathname: '/buyer/order-qr', params: { orderId: order._id } })}
          />
        ) : order.status === 'completed' && !order.reviewed ? (
          <Button
            label="Đánh giá"
            size="S"
            style={{ flex: 1 }}
            onPress={() => router.push({ pathname: '/buyer/order-review', params: { orderId: order._id } })}
          />
        ) : null}
      </Row>
    </Card>
  );
}

export default function Orders() {
  const [tab, setTab] = useState<OrdersTab>('upcoming');
  const ordersQuery = useQuery({
    queryKey: ['buyer-orders'],
    queryFn: async () => (await api.get<Order[]>('/orders')).data,
  });
  const vouchersQuery = useQuery({
    queryKey: ['buyer-vouchers'],
    queryFn: async () => (await api.get<Voucher[]>('/orders/vouchers')).data,
  });

  const orders = useMemo(() => ordersQuery.data ?? [], [ordersQuery.data]);
  const visibleOrders = orders.filter((order) => {
    if (tab === 'upcoming') return order.status === 'pending' || order.status === 'ready';
    return order.status === tab;
  });
  const counts = {
    upcoming: orders.filter((order) => order.status === 'pending' || order.status === 'ready').length,
    completed: orders.filter((order) => order.status === 'completed').length,
    cancelled: orders.filter((order) => order.status === 'cancelled').length,
  };
  const tabEmptyCopy: Record<OrdersTab, string> = {
    upcoming: 'Đơn bạn sắp đến nhận sẽ xuất hiện ở đây.',
    completed: 'Các đơn đã nhận thành công sẽ được lưu tại đây.',
    cancelled: 'Đơn hàng đã hủy sẽ xuất hiện tại đây.',
  };

  return (
    <Screen
      scroll
      contentStyle={{ paddingTop: 16, paddingBottom: 24, gap: 16 }}
      refreshControl={<RefreshControl refreshing={ordersQuery.isRefetching || vouchersQuery.isRefetching} onRefresh={() => void Promise.all([ordersQuery.refetch(), vouchersQuery.refetch()])} tintColor={colors.primary500} colors={[colors.primary500]} />}
    >
      <Row between>
        <View style={{ gap: 2 }}>
          <Text variant="h1">Đơn hàng</Text>
          <Text variant="bodyS" color={colors.textSecondary}>Theo dõi những túi bạn đã đặt.</Text>
        </View>
        <Button
          label={`Voucher${vouchersQuery.data ? ` (${vouchersQuery.data.length})` : ''}`}
          size="S"
          variant="secondary"
          full={false}
          icon={Ticket}
          onPress={() => router.push('/buyer/vouchers')}
        />
      </Row>
      {vouchersQuery.isError ? <Text variant="caption" color={colors.error}>Không tải được ví voucher: {errorMessage(vouchersQuery.error)}</Text> : null}

      <View style={{ flexDirection: 'row', gap: 8 }}>
        {TABS.map((item) => (
          <Chip
            key={item.id}
            label={`${item.label}${ordersQuery.data ? ` (${counts[item.id]})` : ''}`}
            selected={tab === item.id}
            onPress={() => setTab(item.id)}
            style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 8 }}
          />
        ))}
      </View>

      {tab === 'upcoming' ? (
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderColor: colors.primary50, backgroundColor: colors.primary50 }}>
          <Clock3 size={20} color={colors.primary700} />
          <Text variant="caption" color={colors.primary700} style={{ flex: 1 }}>
            Nhắc bạn: hãy đến trước giờ nhận 15 phút để cửa hàng chuẩn bị túi.
          </Text>
        </Card>
      ) : null}
      {ordersQuery.isLoading ? <Loading style={{ minHeight: 180 }} /> : null}
      {ordersQuery.isError ? (
        <Card style={{ gap: 12, alignItems: 'center' }}>
          <Text color={colors.error} center>{errorMessage(ordersQuery.error)}</Text>
          <Button label="Thử lại" size="S" variant="secondary" onPress={() => ordersQuery.refetch()} />
        </Card>
      ) : null}
      {ordersQuery.data && visibleOrders.length === 0 ? (
        <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 28 }}>
          <MapPin size={24} color={colors.primary500} />
          <Text variant="h3">{tab === 'upcoming' ? 'Chưa có đơn sắp nhận' : tab === 'completed' ? 'Chưa có đơn đã nhận' : 'Chưa có đơn đã hủy'}</Text>
          <Text variant="bodyS" color={colors.textSecondary} center>{tabEmptyCopy[tab]}</Text>
          {tab === 'upcoming' ? <Button label="Khám phá túi bất ngờ" size="S" onPress={() => router.push('/buyer/home')} /> : null}
        </Card>
      ) : null}
      {visibleOrders.map((order) => <OrderCard key={order._id} order={order} />)}
    </Screen>
  );
}
