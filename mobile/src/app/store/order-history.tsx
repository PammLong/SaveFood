import { useMemo, useState } from 'react';
import { Image, Modal, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Clock, X } from 'lucide-react-native';
import { api, errorMessage, imageUrl } from '@/api/client';
import type { Order } from '@/api/types';
import { Button, Card, Chip, Loading, Row, Screen, Text, TopAppBar } from '@/components/ui';
import { colors, radius, shadow } from '@/theme';
import { dateVN, initials, money, timeVN } from '@/utils/format';

type RangeKey = 'today' | '7d' | '30d' | 'custom';

const RANGE_OPTIONS: { key: RangeKey; label: string }[] = [
  { key: 'today', label: 'Hôm nay' },
  { key: '7d', label: '7 ngày' },
  { key: '30d', label: '30 ngày' },
  { key: 'custom', label: 'Tùy chọn' },
];

const CUSTOM_PRESETS = [
  { days: 14, label: '14 ngày gần đây' },
  { days: 90, label: '90 ngày gần đây' },
  { days: 365, label: 'Tất cả 1 năm' },
] as const;

function startOfDay(d: Date) {
  const copy = new Date(d);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function dayGroupLabel(iso: string) {
  const d = startOfDay(new Date(iso)).getTime();
  const today = startOfDay(new Date()).getTime();
  const yesterday = today - 864e5;
  if (d === today) return 'Hôm nay';
  if (d === yesterday) return 'Hôm qua';
  return dateVN(iso);
}

const STATUS_BADGE = {
  completed: { label: 'Đã nhận', bg: colors.bg, color: colors.textSecondary },
  cancelled: { label: 'Đã hủy', bg: colors.errorBg, color: colors.error },
  ready: { label: 'Chờ nhận', bg: colors.primary50, color: colors.primary700 },
  pending: { label: 'Đơn mới', bg: colors.accent50, color: colors.accent500 },
} as const;

export default function StoreOrderHistoryScreen() {
  const [range, setRange] = useState<RangeKey>('7d');
  const [customDays, setCustomDays] = useState<number>(14);
  const [customOpen, setCustomOpen] = useState(false);

  const ordersQuery = useQuery({
    queryKey: ['store-orders'],
    queryFn: async () => (await api.get<Order[]>('/orders')).data,
  });

  const filtered = useMemo(() => {
    const all = ordersQuery.data ?? [];
    const todayStart = startOfDay(new Date()).getTime();
    const minTime =
      range === 'today'
        ? todayStart
        : range === '7d'
          ? todayStart - 6 * 864e5
          : range === '30d'
            ? todayStart - 29 * 864e5
            : todayStart - (customDays - 1) * 864e5;

    return all.filter((o) => {
      const ts = new Date(o.completedAt ?? o.createdAt).getTime();
      return ts >= minTime;
    });
  }, [ordersQuery.data, range, customDays]);

  const completedCount = useMemo(
    () => filtered.filter((o) => o.status === 'completed').length,
    [filtered],
  );
  const cancelledCount = useMemo(
    () => filtered.filter((o) => o.status === 'cancelled').length,
    [filtered],
  );

  const groups = useMemo(() => {
    const ordered: { label: string; items: Order[] }[] = [];
    const indexMap = new Map<string, number>();
    for (const order of filtered) {
      const label = dayGroupLabel(order.completedAt ?? order.createdAt);
      const existing = indexMap.get(label);
      if (existing === undefined) {
        indexMap.set(label, ordered.length);
        ordered.push({ label, items: [order] });
      } else {
        ordered[existing].items.push(order);
      }
    }
    return ordered;
  }, [filtered]);

  return (
    <>
      <Screen
        bg={colors.bg}
        scroll
        header={<TopAppBar title="Lịch sử đơn" />}
        contentStyle={{ paddingTop: 4, paddingBottom: 24, gap: 12 }}
        refreshControl={
          <RefreshControl
            refreshing={ordersQuery.isRefetching}
            onRefresh={() => ordersQuery.refetch()}
            tintColor={colors.primary500}
            colors={[colors.primary500]}
          />
        }
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 6 }}
        >
          {RANGE_OPTIONS.map((item) => (
            <Chip
              key={item.key}
              label={item.key === 'custom' && range === 'custom' ? `${customDays} ngày` : item.label}
              selected={range === item.key}
              style={{ paddingHorizontal: 12, height: 36 }}
              onPress={() => {
                if (item.key === 'custom') setCustomOpen(true);
                else setRange(item.key);
              }}
            />
          ))}
        </ScrollView>

        <Card
          style={{
            flexDirection: 'row',
            paddingVertical: 12,
            paddingHorizontal: 0,
            borderWidth: 0,
            ...shadow.card,
          }}
        >
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text variant="h3">{filtered.length}</Text>
            <Text variant="caption" color={colors.textSecondary}>Tổng đơn</Text>
          </View>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text variant="h3" color={colors.primary500}>{completedCount}</Text>
            <Text variant="caption" color={colors.textSecondary}>Đã nhận</Text>
          </View>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text variant="h3" color={colors.error}>{cancelledCount}</Text>
            <Text variant="caption" color={colors.textSecondary}>Đã hủy</Text>
          </View>
        </Card>

        {ordersQuery.isLoading ? <Loading style={{ minHeight: 200 }} /> : null}

        {ordersQuery.isError ? (
          <Card style={{ alignItems: 'center', gap: 12, paddingVertical: 24 }}>
            <Text variant="bodyS" color={colors.error} center>
              {errorMessage(ordersQuery.error)}
            </Text>
            <Button label="Thử lại" size="S" variant="secondary" full={false} onPress={() => ordersQuery.refetch()} />
          </Card>
        ) : null}

        {!ordersQuery.isLoading && !ordersQuery.isError && groups.length === 0 ? (
          <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 28 }}>
            <Text variant="h3">Không có đơn nào</Text>
            <Text variant="bodyS" color={colors.textSecondary} center>
              Thử chọn khoảng thời gian khác để xem lịch sử đơn hàng.
            </Text>
          </Card>
        ) : null}

        {groups.map((group) => (
          <View key={group.label} style={{ gap: 12 }}>
            <Text variant="bodySMedium" color={colors.textSecondary}>
              {group.label}
            </Text>
            {group.items.map((order) => {
              const badge = STATUS_BADGE[order.status];
              const avatarUri = imageUrl(order.buyer?.avatar);
              const ts = order.completedAt ?? order.createdAt;
              const timeLabel =
                order.status === 'completed'
                  ? `Đã nhận lúc ${timeVN(ts)}`
                  : order.status === 'cancelled'
                    ? `Đã hủy lúc ${timeVN(ts)}`
                    : `Đặt lúc ${timeVN(ts)}`;
              const amount =
                order.status === 'completed'
                  ? Math.round((order.total ?? 0) * 0.9)
                  : (order.total ?? 0);

              return (
                <Card
                  key={order._id}
                  onPress={() => router.push({ pathname: '/store/order-detail', params: { id: order._id } })}
                  style={{ padding: 14, gap: 10, borderWidth: 0, ...shadow.card }}
                >
                  <Row gap={10}>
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
                      {avatarUri ? (
                        <Image source={{ uri: avatarUri }} style={{ width: 36, height: 36 }} resizeMode="cover" />
                      ) : (
                        <Text variant="captionMedium" color={colors.primary700}>
                          {initials(order.buyer?.name)}
                        </Text>
                      )}
                    </View>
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
                        backgroundColor: badge.bg,
                        paddingHorizontal: 10,
                        paddingVertical: 4,
                      }}
                    >
                      <Text variant="captionMedium" color={badge.color}>
                        {badge.label}
                      </Text>
                    </View>
                  </Row>

                  <Row gap={4}>
                    <Clock size={14} color={colors.textSecondary} strokeWidth={2} />
                    <Text variant="caption" color={colors.textSecondary} style={{ flex: 1 }}>
                      {timeLabel}
                    </Text>
                    <Text variant="bodySMedium">{money(amount)}</Text>
                  </Row>
                </Card>
              );
            })}
          </View>
        ))}
      </Screen>

      <Modal visible={customOpen} transparent animationType="fade" onRequestClose={() => setCustomOpen(false)}>
        <Pressable
          onPress={() => setCustomOpen(false)}
          style={{ flex: 1, justifyContent: 'center', padding: 20, backgroundColor: colors.overlay }}
        >
          <Pressable
            onPress={() => undefined}
            style={{
              backgroundColor: colors.surface,
              borderRadius: radius.lg,
              padding: 20,
              gap: 12,
            }}
          >
            <Row between>
              <Text variant="h3">Chọn khoảng thời gian</Text>
              <Pressable onPress={() => setCustomOpen(false)} hitSlop={8}>
                <X size={22} color={colors.text} />
              </Pressable>
            </Row>

            {CUSTOM_PRESETS.map((preset) => (
              <Button
                key={preset.days}
                label={preset.label}
                size="S"
                variant={range === 'custom' && customDays === preset.days ? 'primary' : 'secondary'}
                onPress={() => {
                  setCustomDays(preset.days);
                  setRange('custom');
                  setCustomOpen(false);
                }}
              />
            ))}
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

