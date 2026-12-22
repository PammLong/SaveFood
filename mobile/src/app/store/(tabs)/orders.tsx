import { useState } from 'react';
import { Alert, RefreshControl, ScrollView, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, errorMessage } from '@/api/client';
import type { Order, OrderStatus } from '@/api/types';
import { Button, Card, Chip, Loading, Row, Screen, Text } from '@/components/ui';
import { colors, radius } from '@/theme';
import { dateVN, money } from '@/utils/format';

type OrderFilter = 'all' | 'pending' | 'ready' | 'completed' | 'cancelled';
type OrderAction = 'ready' | 'cancel';

const FILTERS: { key: OrderFilter; label: string }[] = [
  { key: 'all', label: 'Tất cả' },
  { key: 'pending', label: 'Chờ xử lý' },
  { key: 'ready', label: 'Sẵn sàng' },
  { key: 'completed', label: 'Hoàn thành' },
  { key: 'cancelled', label: 'Đã hủy' },
];

const ORDER_STATUS: Record<OrderStatus, { label: string; color: string; background: string }> = {
  pending: { label: 'Chờ xử lý', color: colors.warning, background: colors.warningBg },
  ready: { label: 'Sẵn sàng nhận', color: colors.primary700, background: colors.primary50 },
  completed: { label: 'Hoàn thành', color: colors.success, background: colors.primary50 },
  cancelled: { label: 'Đã hủy', color: colors.textSecondary, background: colors.bg },
};

function StoreOrderCard({
  order,
  loadingAction,
  actionDisabled,
  onReady,
  onCancel,
}: {
  order: Order;
  loadingAction?: OrderAction;
  actionDisabled: boolean;
  onReady: () => void;
  onCancel: () => void;
}) {
  const status = ORDER_STATUS[order.status];
  return (
    <Card style={{ gap: 12 }}>
      <Row between>
        <Text variant="bodySMedium">Mã đơn {order.code}</Text>
        <View style={{ borderRadius: radius.pill, backgroundColor: status.background, paddingHorizontal: 10, paddingVertical: 5 }}>
          <Text variant="captionMedium" color={status.color}>{status.label}</Text>
        </View>
      </Row>
      <View style={{ gap: 4 }}>
        <Text variant="h3">{order.bag?.title ?? 'Túi bất ngờ'}</Text>
        <Text variant="bodyS" color={colors.textSecondary}>
          {order.buyer?.name ?? 'Khách hàng'} · {order.qty} túi
        </Text>
      </View>
      {order.pickupSlot ? (
        <Row between>
          <Text variant="bodyS" color={colors.textSecondary}>Giờ nhận</Text>
          <Text variant="bodySMedium">{order.pickupSlot}</Text>
        </Row>
      ) : null}
      <Row between>
        <Text variant="bodyS" color={colors.textSecondary}>Ngày đặt</Text>
        <Text variant="bodySMedium">{dateVN(order.createdAt)}</Text>
      </Row>
      <Row between>
        <Text variant="bodySMedium">Tổng đơn</Text>
        <Text variant="h3" color={colors.primary700}>{money(order.total)}</Text>
      </Row>
      {order.status === 'pending' || order.status === 'ready' ? (
        <Row gap={8}>
          {order.status === 'pending' ? (
            <Button
              label="Xác nhận đơn"
              size="S"
              loading={loadingAction === 'ready'}
              disabled={actionDisabled}
              style={{ flex: 1 }}
              onPress={onReady}
            />
          ) : null}
          <Button
            label="Hủy đơn"
            size="S"
            variant="danger"
            loading={loadingAction === 'cancel'}
            disabled={actionDisabled}
            style={{ flex: 1 }}
            onPress={onCancel}
          />
        </Row>
      ) : null}
    </Card>
  );
}

export default function StoreOrders() {
  const [filter, setFilter] = useState<OrderFilter>('all');
  const [pendingActions, setPendingActions] = useState<Record<string, OrderAction>>({});
  const queryClient = useQueryClient();
  const ordersQuery = useQuery({
    queryKey: ['store-orders', filter],
    queryFn: async () => (
      await api.get<Order[]>('/orders', { params: filter === 'all' ? undefined : { status: filter } })
    ).data,
  });

  const orderMutation = useMutation({
    mutationFn: async ({ orderId, action }: { orderId: string; action: OrderAction }) => {
      if (action === 'ready') await api.post(`/orders/${orderId}/ready`);
      else await api.post(`/orders/${orderId}/cancel`, { reason: 'Cửa hàng không thể chuẩn bị đơn này' });
    },
    onMutate: ({ orderId, action }) => setPendingActions((current) => ({ ...current, [orderId]: action })),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['store-orders'] }),
        queryClient.invalidateQueries({ queryKey: ['store-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['store-bags'] }),
      ]);
    },
    onError: (error) => Alert.alert('Không thể cập nhật đơn hàng', errorMessage(error)),
    onSettled: (_data, _error, { orderId }) => {
      setPendingActions((current) => {
        const next = { ...current };
        delete next[orderId];
        return next;
      });
    },
  });

  const confirmCancel = (order: Order) => {
    Alert.alert('Hủy đơn hàng?', `Xác nhận hủy đơn ${order.code}?`, [
      { text: 'Quay lại', style: 'cancel' },
      { text: 'Hủy đơn', style: 'destructive', onPress: () => orderMutation.mutate({ orderId: order._id, action: 'cancel' }) },
    ]);
  };

  return (
    <Screen
      scroll
      contentStyle={{ paddingTop: 16, paddingBottom: 24, gap: 16 }}
      refreshControl={
        <RefreshControl
          refreshing={ordersQuery.isRefetching}
          onRefresh={() => ordersQuery.refetch()}
          tintColor={colors.primary500}
          colors={[colors.primary500]}
        />
      }
    >
      <View style={{ gap: 4 }}>
        <Text variant="h1">Đơn hàng</Text>
        <Text variant="bodyS" color={colors.textSecondary}>Theo dõi và xử lý đơn hàng của cửa hàng.</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {FILTERS.map((item) => (
          <Chip key={item.key} label={item.label} selected={filter === item.key} onPress={() => setFilter(item.key)} />
        ))}
      </ScrollView>

      {ordersQuery.isLoading ? <Loading style={{ minHeight: 180 }} /> : null}
      {ordersQuery.isError ? (
        <Card style={{ alignItems: 'center', gap: 12 }}>
          <Text variant="bodyS" color={colors.error} center>{errorMessage(ordersQuery.error)}</Text>
          <Button label="Thử lại" size="S" variant="secondary" onPress={() => ordersQuery.refetch()} />
        </Card>
      ) : null}
      {ordersQuery.data?.length === 0 ? (
        <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 28 }}>
          <Text variant="h3">Chưa có đơn hàng</Text>
          <Text variant="bodyS" color={colors.textSecondary} center>
            Đơn hàng thuộc trạng thái này sẽ xuất hiện ở đây.
          </Text>
        </Card>
      ) : null}
      {ordersQuery.data?.map((order) => {
        const loadingAction = pendingActions[order._id];
        return (
          <StoreOrderCard
            key={order._id}
            order={order}
            loadingAction={loadingAction}
            actionDisabled={!!loadingAction}
            onReady={() => orderMutation.mutate({ orderId: order._id, action: 'ready' })}
            onCancel={() => confirmCancel(order)}
          />
        );
      })}
    </Screen>
  );
}
