import { useMemo, useState } from 'react';
import { Alert, Image, Pressable, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Clock, History, PackageCheck, QrCode } from 'lucide-react-native';
import { api, errorMessage, imageUrl } from '@/api/client';
import type { Order } from '@/api/types';
import { Button, Card, IconButton, Loading, Row, Screen, Text } from '@/components/ui';
import { colors, radius, shadow } from '@/theme';
import { initials, money, timeVN } from '@/utils/format';

type OrderTab = 'pending' | 'ready' | 'completed';
type OrderAction = 'ready' | 'cancel';

function OrderAvatar({ name, avatar }: { name?: string; avatar?: string }) {
  const uri = imageUrl(avatar);
  return (
    <View
      style={{
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: colors.primary50,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      {uri ? (
        <Image source={{ uri }} style={{ width: 36, height: 36 }} resizeMode="cover" />
      ) : (
        <Text variant="captionMedium" color={colors.primary700}>
          {initials(name)}
        </Text>
      )}
    </View>
  );
}

function StoreOrderCard({
  order,
  loadingAction,
  actionDisabled,
  onOpen,
  onReady,
  onCancel,
  onScan,
}: {
  order: Order;
  loadingAction?: OrderAction;
  actionDisabled: boolean;
  onOpen: () => void;
  onReady: () => void;
  onCancel: () => void;
  onScan: () => void;
}) {
  const isNew = order.status === 'pending';
  const isReady = order.status === 'ready';
  const isDone = order.status === 'completed';

  const statusPill = isNew
    ? { label: 'Đơn mới', bg: colors.accent50, color: colors.accent500 }
    : isReady
      ? { label: 'Chờ nhận', bg: colors.primary50, color: colors.primary700 }
      : { label: 'Đã nhận', bg: colors.bg, color: colors.textSecondary };

  const pickupText = isDone
    ? `Đã nhận lúc ${timeVN(order.completedAt ?? order.createdAt)}`
    : `Nhận ${order.pickupSlot ?? 'theo khung giờ đã chọn'}`;

  const displayAmount = isDone ? Math.round((order.total ?? 0) * 0.9) : (order.total ?? 0);

  return (
    <Card
      style={{
        gap: 10,
        padding: 14,
        borderWidth: isNew ? 1.5 : 1,
        borderColor: isNew ? colors.accent500 : colors.border,
        ...shadow.card,
      }}
    >
      <Pressable
        onPress={onOpen}
        style={({ pressed }) => ({ gap: 10, opacity: pressed ? 0.78 : 1 })}
      >
        <Row gap={10}>
          <OrderAvatar name={order.buyer?.name} avatar={order.buyer?.avatar} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text variant="bodySMedium" numberOfLines={1}>
              {order.buyer?.name ?? 'Khách hàng'}
            </Text>
            <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>
              #{order.code} · {order.qty} túi bất ngờ
            </Text>
          </View>
          <View
            style={{
              borderRadius: radius.pill,
              backgroundColor: statusPill.bg,
              paddingHorizontal: 10,
              paddingVertical: 4,
            }}
          >
            <Text variant="captionMedium" color={statusPill.color}>
              {statusPill.label}
            </Text>
          </View>
        </Row>

        <Row gap={4}>
          <Clock size={14} color={colors.textSecondary} strokeWidth={2} />
          <Text variant="caption" color={colors.textSecondary} numberOfLines={1} style={{ flex: 1 }}>
            {pickupText}
          </Text>
          <Text variant="bodySMedium">{money(displayAmount)}</Text>
        </Row>
      </Pressable>

      {isNew ? (
        <Row gap={10}>
          <Button
            label="Từ chối"
            size="S"
            variant="secondary"
            loading={loadingAction === 'cancel'}
            disabled={actionDisabled}
            style={{ flex: 1 }}
            onPress={onCancel}
          />
          <Button
            label="Xác nhận đơn"
            size="S"
            loading={loadingAction === 'ready'}
            disabled={actionDisabled}
            style={{ flex: 1 }}
            onPress={onReady}
          />
        </Row>
      ) : null}

      {isReady ? (
        <Row gap={10}>
          <Button
            label="Chi tiết"
            size="S"
            variant="secondary"
            style={{ flex: 1 }}
            onPress={onOpen}
          />
          <Button
            label="Quét mã QR"
            size="S"
            icon={QrCode}
            style={{ flex: 1 }}
            onPress={onScan}
          />
        </Row>
      ) : null}
    </Card>
  );
}

export default function StoreOrders() {
  const [tab, setTab] = useState<OrderTab>('pending');
  const [pendingActions, setPendingActions] = useState<Record<string, OrderAction>>({});
  const queryClient = useQueryClient();

  const ordersQuery = useQuery({
    queryKey: ['store-orders'],
    queryFn: async () => (await api.get<Order[]>('/orders')).data,
  });

  const allOrders = ordersQuery.data ?? [];
  const pendingOrders = useMemo(() => allOrders.filter((o) => o.status === 'pending'), [allOrders]);
  const readyOrders = useMemo(() => allOrders.filter((o) => o.status === 'ready'), [allOrders]);
  const completedOrders = useMemo(() => allOrders.filter((o) => o.status === 'completed'), [allOrders]);

  const list = tab === 'pending' ? pendingOrders : tab === 'ready' ? readyOrders : completedOrders;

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
    Alert.alert('Từ chối đơn hàng?', `Đơn #${order.code} sẽ bị hủy và hoàn lại số lượng túi.`, [
      { text: 'Quay lại', style: 'cancel' },
      {
        text: 'Từ chối',
        style: 'destructive',
        onPress: () => orderMutation.mutate({ orderId: order._id, action: 'cancel' }),
      },
    ]);
  };

  const tabs: { key: OrderTab; label: string }[] = [
    { key: 'pending', label: `Mới (${pendingOrders.length})` },
    { key: 'ready', label: `Chờ nhận (${readyOrders.length})` },
    { key: 'completed', label: 'Đã nhận' },
  ];

  const emptyCopy =
    tab === 'pending'
      ? { title: 'Chưa có đơn hàng mới', desc: 'Đơn khách mới đặt sẽ xuất hiện tại đây để bạn xác nhận.' }
      : tab === 'ready'
        ? { title: 'Chưa có đơn chờ nhận', desc: 'Các đơn đã xác nhận sẽ nằm ở đây chờ khách đến quét mã QR.' }
        : { title: 'Chưa có đơn đã nhận', desc: 'Đơn đã giao thành công cho khách sẽ hiển thị tại đây.' };

  return (
    <Screen
      bg={colors.bg}
      edges={['top']}
      scroll
      contentStyle={{ paddingTop: 8, paddingBottom: 24, gap: 14 }}
      refreshControl={
        <RefreshControl
          refreshing={ordersQuery.isRefetching}
          onRefresh={() => ordersQuery.refetch()}
          tintColor={colors.primary500}
          colors={[colors.primary500]}
        />
      }
    >
      <Row between>
        <Text variant="h1">Đơn hàng</Text>
        <Row gap={4}>
          <IconButton
            icon={QrCode}
            size={22}
            color={colors.primary700}
            bg={colors.primary50}
            onPress={() => router.push('/store/order-scan')}
          />
          <IconButton
            icon={History}
            size={22}
            color={colors.text}
            bg={colors.surface}
            style={{ borderWidth: 1, borderColor: colors.border }}
            onPress={() => router.push('/store/order-history')}
          />
        </Row>
      </Row>

      <View
        style={{
          flexDirection: 'row',
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        }}
      >
        {tabs.map((item) => {
          const active = tab === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => setTab(item.key)}
              style={{ flex: 1, alignItems: 'center', paddingTop: 12, gap: 10 }}
            >
              <Text
                variant={active ? 'bodySMedium' : 'bodyS'}
                color={active ? colors.primary500 : colors.textSecondary}
                numberOfLines={1}
              >
                {item.label}
              </Text>
              <View
                style={{
                  height: 3,
                  width: '100%',
                  borderRadius: 2,
                  backgroundColor: active ? colors.primary500 : 'transparent',
                }}
              />
            </Pressable>
          );
        })}
      </View>

      {tab === 'pending' ? (
        <Row
          gap={8}
          style={{
            backgroundColor: colors.accent50,
            borderRadius: radius.md,
            padding: 10,
          }}
        >
          <Clock size={19} color={colors.accent500} strokeWidth={2} />
          <Text variant="captionMedium" color={colors.text} style={{ flex: 1 }}>
            Xác nhận đơn trong 10 phút để giữ tỷ lệ phản hồi tốt
          </Text>
        </Row>
      ) : null}

      {ordersQuery.isLoading ? <Loading style={{ minHeight: 200 }} /> : null}

      {ordersQuery.isError ? (
        <Card style={{ alignItems: 'center', gap: 12, paddingVertical: 24 }}>
          <Text variant="bodyS" color={colors.error} center>
            {errorMessage(ordersQuery.error)}
          </Text>
          <Button label="Thử lại" size="S" variant="secondary" full={false} onPress={() => ordersQuery.refetch()} />
        </Card>
      ) : null}

      {!ordersQuery.isLoading && !ordersQuery.isError && list.length === 0 ? (
        <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 28 }}>
          <PackageCheck size={28} color={colors.primary500} />
          <Text variant="h3" center>{emptyCopy.title}</Text>
          <Text variant="bodyS" color={colors.textSecondary} center>
            {emptyCopy.desc}
          </Text>
          {tab === 'completed' ? (
            <Button
              label="Xem lịch sử đơn"
              size="S"
              variant="secondary"
              full={false}
              onPress={() => router.push('/store/order-history')}
            />
          ) : null}
        </Card>
      ) : null}

      {!ordersQuery.isLoading && !ordersQuery.isError && list.length > 0 ? (
        <View style={{ gap: 14 }}>
          {list.map((order) => {
            const loadingAction = pendingActions[order._id];
            return (
              <StoreOrderCard
                key={order._id}
                order={order}
                loadingAction={loadingAction}
                actionDisabled={!!loadingAction}
                onOpen={() => router.push({ pathname: '/store/order-detail', params: { id: order._id } })}
                onReady={() => orderMutation.mutate({ orderId: order._id, action: 'ready' })}
                onCancel={() => confirmCancel(order)}
                onScan={() => router.push({ pathname: '/store/order-scan', params: { orderId: order._id } })}
              />
            );
          })}
          {tab === 'completed' ? (
            <Button
              label="Xem toàn bộ lịch sử đơn"
              variant="secondary"
              size="S"
              onPress={() => router.push('/store/order-history')}
            />
          ) : null}
        </View>
      ) : null}
    </Screen>
  );
}
