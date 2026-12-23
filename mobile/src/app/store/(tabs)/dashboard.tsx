import { useState } from 'react';
import { Alert, Image, Pressable, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  CircleDollarSign,
  Clock3,
  Leaf,
  PackageCheck,
  ShoppingBag,
  Star,
  Store as StoreIcon,
} from 'lucide-react-native';
import { api, errorMessage, imageUrl } from '@/api/client';
import type { StoreDashboard, StoreRecentOrder } from '@/api/types';
import { Button, Card, IconButton, Loading, Row, Screen, Text, Toggle } from '@/components/ui';
import { colors, radius, shadow } from '@/theme';
import { initials, money, num } from '@/utils/format';

type OrderAction = 'ready' | 'cancel';

function MetricCard({
  icon: Icon,
  label,
  value,
  accent = false,
}: {
  icon: typeof CircleDollarSign;
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <Card style={{ flexBasis: '48%', flexGrow: 1, minWidth: 0, minHeight: 118, padding: 14, gap: 6, ...shadow.card }}>
      <View style={{ width: 32, height: 32, borderRadius: radius.sm, backgroundColor: accent ? colors.accent50 : colors.primary50, alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={18} color={accent ? colors.accent500 : colors.primary500} />
      </View>
      <Text variant="h2">{value}</Text>
      <Text variant="caption" color={colors.textSecondary}>{label}</Text>
    </Card>
  );
}

function StoreOrderCard({
  order,
  loadingAction,
  actionDisabled,
  onReady,
  onCancel,
}: {
  order: StoreRecentOrder;
  loadingAction?: OrderAction;
  actionDisabled: boolean;
  onReady: () => void;
  onCancel: () => void;
}) {
  return (
    <Card style={{ gap: 10, borderColor: colors.accent500, borderWidth: 1.5, ...shadow.card }}>
      <Row gap={10}>
        <View style={{ width: 36, height: 36, borderRadius: radius.pill, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center' }}>
          <Text variant="captionMedium" color={colors.primary700}>{initials(order.buyer?.name)}</Text>
        </View>
        <View style={{ flex: 1, gap: 1 }}>
          <Text variant="bodySMedium">{order.buyer?.name ?? 'Khách hàng'}</Text>
          <Text variant="caption" color={colors.textSecondary}>{order.code} · {order.qty} túi bất ngờ</Text>
        </View>
        <View style={{ borderRadius: radius.pill, backgroundColor: colors.accent50, paddingHorizontal: 9, paddingVertical: 5 }}>
          <Text variant="captionMedium" color={colors.accent500}>Đơn mới</Text>
        </View>
      </Row>

      <Row between>
        <Row gap={5} style={{ flex: 1 }}>
          <Clock3 size={14} color={colors.textSecondary} />
          <Text variant="caption" color={colors.textSecondary}>Nhận {order.pickupSlot ?? 'Theo khung giờ đã chọn'}</Text>
        </Row>
        <Text variant="bodySMedium">{money(order.total)}</Text>
      </Row>
      {order.bag?.title ? <Text variant="caption" color={colors.textSecondary}>{order.bag.title}</Text> : null}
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
    </Card>
  );
}

function todayOpeningHours(openingHours?: StoreDashboard['store']['openingHours']) {
  if (!openingHours) return undefined;
  const day = new Date().getDay();
  const key = day === 0 ? 'CN' : `T${day + 1}`;
  return openingHours[key];
}

export default function StoreDashboard() {
  const [isOpen, setIsOpen] = useState(true);
  const [pendingActions, setPendingActions] = useState<Record<string, OrderAction>>({});
  const queryClient = useQueryClient();
  const dashboardQuery = useQuery({
    queryKey: ['store-dashboard'],
    queryFn: async () => (await api.get<StoreDashboard>('/stores/mine/dashboard')).data,
  });
  const data = dashboardQuery.data;

  const orderMutation = useMutation({
    mutationFn: async ({ orderId, action }: { orderId: string; action: OrderAction }) => {
      if (action === 'ready') {
        await api.post(`/orders/${orderId}/ready`);
      } else {
        await api.post(`/orders/${orderId}/cancel`, { reason: 'Cửa hàng không thể chuẩn bị đơn này' });
      }
    },
    onMutate: ({ orderId, action }) => setPendingActions((current) => ({ ...current, [orderId]: action })),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['store-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['store-orders'] }),
        queryClient.invalidateQueries({ queryKey: ['store-bags'] }),
      ]);
    },
    onError: (error) => Alert.alert('Không thể cập nhật đơn hàng', errorMessage(error)),
    onSettled: (_data, _error, variables) => {
      setPendingActions((current) => {
        const next = { ...current };
        delete next[variables.orderId];
        return next;
      });
    },
  });

  const confirmCancel = (order: StoreRecentOrder) => {
    Alert.alert('Từ chối đơn hàng?', `Đơn ${order.code} sẽ được hủy và số lượng túi được hoàn lại.`, [
      { text: 'Quay lại', style: 'cancel' },
      { text: 'Từ chối đơn', style: 'destructive', onPress: () => orderMutation.mutate({ orderId: order._id, action: 'cancel' }) },
    ]);
  };

  const storeLogo = imageUrl(data?.store.logo);
  const hours = todayOpeningHours(data?.store.openingHours);
  const pendingOrders = data?.recent.filter((order) => order.status === 'pending') ?? [];

  return (
    <Screen
      scroll
      contentStyle={{ paddingTop: 8, paddingBottom: 16, gap: 14 }}
      refreshControl={
        <RefreshControl
          refreshing={dashboardQuery.isRefetching}
          onRefresh={() => dashboardQuery.refetch()}
          tintColor={colors.primary500}
          colors={[colors.primary500]}
        />
      }
    >
      <Row gap={12}>
        <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: colors.primary50, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
          {storeLogo ? <Image source={{ uri: storeLogo }} style={{ width: 48, height: 48 }} /> : <StoreIcon size={22} color={colors.primary500} />}
        </View>
        <View style={{ flex: 1, gap: 1 }}>
          <Text variant="caption" color={colors.textSecondary}>Xin chào,</Text>
          <Text variant="h3" numberOfLines={1}>{data?.store.name ?? 'Cửa hàng của bạn'}</Text>
        </View>
        <View style={{ width: 44, height: 44, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
          <IconButton icon={Bell} size={22} color={colors.text} onPress={() => router.push('/store/orders')} />
        </View>
      </Row>

      {dashboardQuery.isLoading ? <Loading style={{ minHeight: 180 }} /> : null}
      {dashboardQuery.isError ? (
        <Card style={{ alignItems: 'center', gap: 12 }}>
          <Text color={colors.error} center>{errorMessage(dashboardQuery.error)}</Text>
          <Button label="Thử lại" size="S" variant="secondary" onPress={() => dashboardQuery.refetch()} />
        </Card>
      ) : null}

      {data ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: radius.md, backgroundColor: colors.primary50, paddingHorizontal: 14, paddingVertical: 10 }}>
            <View style={{ width: 10, height: 10, borderRadius: radius.pill, backgroundColor: isOpen ? colors.success : colors.textTertiary }} />
            <View style={{ flex: 1, gap: 1 }}>
              <Text variant="bodySMedium" color={colors.primary700}>{isOpen ? 'Đang mở cửa' : 'Đang đóng cửa'}</Text>
              <Text variant="caption" color={colors.primary700}>
                {isOpen && hours?.to ? `Giờ đóng cửa ${hours.to}` : isOpen ? 'Trạng thái chỉ lưu trong phiên demo' : 'Đã tạm đóng trong phiên demo'}
              </Text>
            </View>
            <Toggle value={isOpen} onChange={setIsOpen} />
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            <MetricCard icon={CircleDollarSign} label="Doanh thu hôm nay" value={money(data.revenueToday)} />
            <MetricCard icon={ShoppingBag} label="Đã bán hôm nay" value={`${data.bagsToday} túi`} />
            <MetricCard icon={Leaf} label="Đồ ăn đã cứu" value={`${num(data.kgSaved)} kg`} />
            <MetricCard icon={Star} label="Đánh giá trung bình" value={data.store.rating === undefined ? '—' : `${data.store.rating.toFixed(1)} ★`} accent />
          </View>

          <View style={{ minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.lg, backgroundColor: colors.accent500 }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="bodySMedium" color={colors.onPrimary}>Còn bánh chưa bán hết?</Text>
              <Text variant="caption" color={colors.onPrimary}>Đăng túi bất ngờ trước giờ đóng cửa</Text>
            </View>
            <Button
              label="Tạo túi"
              size="S"
              variant="secondary"
              full={false}
              style={{ backgroundColor: colors.surface, borderColor: colors.surface }}
              onPress={() => router.push('/store/bags')}
            />
          </View>

          <View style={{ gap: 12 }}>
            <Row between>
              <Text variant="h3">Đơn cần xử lý ({data.pending})</Text>
              <Pressable onPress={() => router.push('/store/orders')} hitSlop={8}>
                <Text variant="bodySMedium" color={colors.primary500}>Xem tất cả</Text>
              </Pressable>
            </Row>
            {pendingOrders.length ? pendingOrders.map((order) => {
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
            }) : (
              <Card style={{ alignItems: 'center', gap: 6, paddingVertical: 24 }}>
                <PackageCheck size={26} color={colors.primary500} />
                <Text variant="bodySMedium">Chưa có đơn cần xử lý</Text>
                <Text variant="caption" color={colors.textSecondary} center>Đơn mới sẽ xuất hiện tại đây.</Text>
              </Card>
            )}
          </View>
          <Text variant="caption" color={colors.textTertiary} center>
            Công tắc trạng thái mở cửa chỉ mô phỏng trong phiên; API hiện chưa lưu trạng thái này.
          </Text>
        </>
      ) : null}
    </Screen>
  );
}
