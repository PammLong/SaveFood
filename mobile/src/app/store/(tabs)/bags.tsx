import { useMemo, useState } from 'react';
import { Alert, Image, Pressable, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Clock, Image as ImageIcon, Plus, ShoppingBag } from 'lucide-react-native';
import { api, errorMessage, imageUrl } from '@/api/client';
import type { Bag, Order } from '@/api/types';
import { Button, Card, Illustration, Loading, Row, Screen, Text, Toggle } from '@/components/ui';
import { colors, radius, shadow } from '@/theme';
import { money } from '@/utils/format';

type FilterTab = 'all' | 'active' | 'soldout';

const STATUS_META = {
  active: { label: 'Đang bán', color: colors.primary700, bg: colors.primary50 },
  paused: { label: 'Tạm dừng', color: colors.accent500, bg: colors.accent50 },
  soldout: { label: 'Hết hàng', color: colors.error, bg: colors.bg },
} as const;

function isSoldout(bag: Bag) {
  return bag.status === 'soldout' || bag.quantity <= 0;
}

function effectiveStatus(bag: Bag): Bag['status'] {
  if (isSoldout(bag)) return 'soldout';
  return bag.status;
}

export default function StoreBagsScreen() {
  const [tab, setTab] = useState<FilterTab>('all');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const bagsQuery = useQuery({
    queryKey: ['store-bags'],
    queryFn: async () => (await api.get<Bag[]>('/stores/mine/bags')).data,
  });

  const ordersQuery = useQuery({
    queryKey: ['store-orders'],
    queryFn: async () => (await api.get<Order[]>('/orders')).data,
  });

  const soldByBag = useMemo(() => {
    const map: Record<string, number> = {};
    for (const order of ordersQuery.data ?? []) {
      if (order.status === 'cancelled') continue;
      const bagId = typeof order.bag === 'string' ? order.bag : order.bag?._id;
      if (!bagId) continue;
      map[bagId] = (map[bagId] ?? 0) + (order.qty ?? 1);
    }
    return map;
  }, [ordersQuery.data]);

  const toggleMutation = useMutation({
    mutationFn: async ({ bagId, status }: { bagId: string; status: 'active' | 'paused' }) => {
      await api.patch(`/stores/mine/bags/${bagId}`, { status });
    },
    onMutate: ({ bagId }) => setUpdatingId(bagId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['store-bags'] }),
        queryClient.invalidateQueries({ queryKey: ['store-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['bags'] }),
      ]);
    },
    onError: (error) => Alert.alert('Không thể cập nhật túi', errorMessage(error)),
    onSettled: () => setUpdatingId(null),
  });

  const allBags = bagsQuery.data ?? [];
  const activeBags = useMemo(() => allBags.filter((b) => effectiveStatus(b) === 'active'), [allBags]);
  const soldoutBags = useMemo(() => allBags.filter((b) => effectiveStatus(b) === 'soldout'), [allBags]);
  const filteredBags = tab === 'all' ? allBags : tab === 'active' ? activeBags : soldoutBags;

  const isEmptyStore = !bagsQuery.isLoading && !bagsQuery.isError && allBags.length === 0;
  const refreshing = bagsQuery.isRefetching || ordersQuery.isRefetching;

  const onRefresh = () => {
    bagsQuery.refetch();
    ordersQuery.refetch();
  };

  const tabs: { key: FilterTab; label: string }[] = [
    { key: 'all', label: `Tất cả (${allBags.length})` },
    { key: 'active', label: isEmptyStore ? 'Đang bán' : `Đang bán (${activeBags.length})` },
    { key: 'soldout', label: isEmptyStore ? 'Hết hàng' : `Hết hàng (${soldoutBags.length})` },
  ];

  const openCreate = () => router.push('/store/bag-create');
  const openEdit = (bag: Bag) => router.push({ pathname: '/store/bag-edit', params: { id: bag._id } });

  return (
    <Screen
      bg={colors.bg}
      edges={['top']}
      scroll
      contentStyle={{ paddingTop: 8, paddingBottom: 24, gap: 14 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={colors.primary500}
          colors={[colors.primary500]}
        />
      }
    >
      <Row between style={{ minHeight: 44 }}>
        <Text variant="h1">Túi bất ngờ</Text>
        {!isEmptyStore ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tạo túi mới"
            onPress={openCreate}
            style={({ pressed }) => ({
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: colors.primary500,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.85 : 1,
            })}
          >
            <Plus size={24} color={colors.onPrimary} strokeWidth={2} />
          </Pressable>
        ) : null}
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
              style={{
                flex: 1,
                alignItems: 'center',
                paddingTop: 12,
                gap: 10,
              }}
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

      {bagsQuery.isLoading ? <Loading style={{ minHeight: 240 }} /> : null}

      {bagsQuery.isError ? (
        <Card style={{ alignItems: 'center', gap: 12, paddingVertical: 24 }}>
          <Text variant="bodyS" color={colors.error} center>
            {errorMessage(bagsQuery.error)}
          </Text>
          <Button label="Thử lại" size="S" variant="secondary" full={false} onPress={onRefresh} />
        </Card>
      ) : null}

      {isEmptyStore ? (
        <View style={{ alignItems: 'center', gap: 14, paddingTop: 40, paddingBottom: 16 }}>
          <Illustration
            icon={ShoppingBag}
            size={180}
            color={colors.primary500}
            bg={colors.primary50}
          />
          <Text variant="h2" center>
            Hôm nay chưa có túi nào
          </Text>
          <Text variant="body" color={colors.textSecondary} center>
            Đăng túi bất ngờ từ đồ ăn còn dư cuối ngày để giảm lãng phí và có thêm doanh thu.
          </Text>
          <Button label="Tạo túi đầu tiên" onPress={openCreate} />
        </View>
      ) : null}

      {!bagsQuery.isLoading && !bagsQuery.isError && allBags.length > 0 && filteredBags.length === 0 ? (
        <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 28 }}>
          <ShoppingBag size={28} color={colors.textTertiary} />
          <Text variant="bodySMedium">
            {tab === 'active' ? 'Chưa có túi đang bán' : 'Chưa có túi hết hàng'}
          </Text>
          <Text variant="caption" color={colors.textSecondary} center>
            {tab === 'active'
              ? 'Bật lại túi tạm dừng hoặc tạo túi mới để khách hàng đặt mua.'
              : 'Các túi đã bán hết số lượng sẽ hiển thị tại đây.'}
          </Text>
        </Card>
      ) : null}

      {!bagsQuery.isLoading && !bagsQuery.isError && filteredBags.length > 0 ? (
        <View style={{ gap: 14 }}>
          {filteredBags.map((bag) => {
            const statusKey = effectiveStatus(bag);
            const meta = STATUS_META[statusKey];
            const img = imageUrl(bag.image);
            const sold = soldByBag[bag._id] ?? 0;
            const total = bag.quantity + sold;
            const pickupRange = `${bag.pickupStart ?? '--:--'} – ${bag.pickupEnd ?? '--:--'}`;
            const stockText =
              statusKey === 'soldout'
                ? sold > 0
                  ? `Đã bán ${sold}/${total}`
                  : 'Hết hàng'
                : statusKey === 'paused'
                  ? `${bag.quantity} túi`
                  : sold > 0
                    ? `Còn ${bag.quantity}/${total} túi`
                    : `Còn ${bag.quantity} túi`;
            const isUpdating = updatingId === bag._id;

            return (
              <Card
                key={bag._id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  padding: 12,
                  borderWidth: 0,
                  ...shadow.card,
                }}
              >
                <Pressable
                  onPress={() => openEdit(bag)}
                  style={({ pressed }) => ({
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    minWidth: 0,
                    opacity: pressed ? 0.78 : 1,
                  })}
                >
                  <View
                    style={{
                      width: 68,
                      height: 68,
                      borderRadius: radius.md,
                      backgroundColor: colors.primary50,
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                      gap: 4,
                      opacity: statusKey === 'active' ? 1 : 0.5,
                    }}
                  >
                    {img ? (
                      <Image source={{ uri: img }} style={{ width: 68, height: 68 }} resizeMode="cover" />
                    ) : (
                      <>
                        <ImageIcon size={24} color={colors.primary500} strokeWidth={2} />
                        <Text variant="caption" color={colors.primary700}>
                          Ảnh
                        </Text>
                      </>
                    )}
                  </View>

                  <View style={{ flex: 1, gap: 3, minWidth: 0 }}>
                    <Text variant="bodyMedium" numberOfLines={1}>
                      {bag.title}
                    </Text>

                    <Row gap={6}>
                      <Text variant="bodySMedium" color={colors.primary500}>
                        {money(bag.price)}
                      </Text>
                      {bag.originalPrice && bag.originalPrice > bag.price ? (
                        <Text variant="caption" color={colors.textTertiary}>
                          {money(bag.originalPrice)}
                        </Text>
                      ) : null}
                    </Row>

                    <Row gap={4}>
                      <Clock size={14} color={colors.textSecondary} strokeWidth={2} />
                      <Text variant="caption" color={colors.textSecondary} numberOfLines={1} style={{ flex: 1 }}>
                        {pickupRange} · {stockText}
                      </Text>
                    </Row>

                    <View
                      style={{
                        alignSelf: 'flex-start',
                        borderRadius: radius.pill,
                        backgroundColor: meta.bg,
                        paddingHorizontal: 10,
                        paddingVertical: 4,
                        marginTop: 1,
                      }}
                    >
                      <Text variant="captionMedium" color={meta.color}>
                        {meta.label}
                      </Text>
                    </View>
                  </View>
                </Pressable>

                {statusKey !== 'soldout' ? (
                  <View
                    pointerEvents={isUpdating || toggleMutation.isPending ? 'none' : 'auto'}
                    style={{ opacity: isUpdating ? 0.5 : 1 }}
                  >
                    <Toggle
                      value={statusKey === 'active'}
                      onChange={(next) =>
                        toggleMutation.mutate({
                          bagId: bag._id,
                          status: next ? 'active' : 'paused',
                        })
                      }
                    />
                  </View>
                ) : null}
              </Card>
            );
          })}
        </View>
      ) : null}
    </Screen>
  );
}
