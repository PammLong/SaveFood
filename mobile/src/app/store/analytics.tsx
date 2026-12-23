import { useMemo, useState } from 'react';
import { RefreshControl, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useQuery } from '@tanstack/react-query';
import { Leaf, Users } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { Order, StoreRevenue } from '@/api/types';
import { Button, Card, Loading, Row, Screen, Text, TopAppBar } from '@/components/ui';
import { colors, radius, shadow } from '@/theme';
import { num } from '@/utils/format';

const HOUR_SLOTS = [9, 11, 12, 14, 15, 17, 19, 20, 21];
const HOUR_LABELS = ['9h', '12h', '15h', '17h', '19h', '21h'];
const CHART_HEIGHT = 110;

function HourlyLineChart({ counts, width }: { counts: number[]; width: number }) {
  if (width <= 0 || counts.length < 2) return null;
  const max = Math.max(...counts, 1);
  const topPad = 14;
  const bottomPad = 10;
  const usableH = CHART_HEIGHT - topPad - bottomPad;

  const points = counts.map((val, idx) => ({
    x: (idx / (counts.length - 1)) * width,
    y: topPad + usableH - (val / max) * usableH,
    val,
  }));

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${width.toFixed(1)} ${CHART_HEIGHT} L 0 ${CHART_HEIGHT} Z`;

  let peakIdx = 0;
  for (let i = 1; i < points.length; i++) {
    if (points[i].val > points[peakIdx].val) peakIdx = i;
  }
  const peak = points[peakIdx];

  return (
    <Svg width={width} height={CHART_HEIGHT}>
      <Path d={areaPath} fill={colors.primary50} />
      <Path
        d={linePath}
        stroke={colors.primary500}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <Circle
        cx={peak.x}
        cy={peak.y}
        r={5}
        fill={colors.surface}
        stroke={colors.primary500}
        strokeWidth={3}
      />
    </Svg>
  );
}

export default function StoreAnalyticsScreen() {
  const [chartWidth, setChartWidth] = useState(0);

  const revenueQuery = useQuery({
    queryKey: ['store-revenue', 30],
    queryFn: async () =>
      (await api.get<StoreRevenue>('/stores/mine/revenue', { params: { days: 30 } })).data,
  });

  const ordersQuery = useQuery({
    queryKey: ['store-orders'],
    queryFn: async () => (await api.get<Order[]>('/orders')).data,
  });

  const stats = useMemo(() => {
    const validOrders = (ordersQuery.data ?? []).filter((o) => o.status !== 'cancelled');
    const slotCounts = HOUR_SLOTS.map(() => 0);
    const buyerCounts = new Map<string, number>();
    let kgSaved = 0;

    for (const order of validOrders) {
      const hour = new Date(order.createdAt).getHours();
      let closestIdx = 0;
      let minDiff = 99;
      for (let i = 0; i < HOUR_SLOTS.length; i++) {
        const diff = Math.abs(hour - HOUR_SLOTS[i]);
        if (diff < minDiff) {
          minDiff = diff;
          closestIdx = i;
        }
      }
      slotCounts[closestIdx] += 1;

      const buyerId = order.buyer?._id;
      if (buyerId) buyerCounts.set(buyerId, (buyerCounts.get(buyerId) ?? 0) + 1);

      const weight = order.bag?.weightKg ?? 0.75;
      kgSaved += weight * (order.qty ?? 1);
    }

    const totalBuyers = buyerCounts.size;
    let returningBuyers = 0;
    buyerCounts.forEach((c) => {
      if (c >= 2) returningBuyers += 1;
    });
    const repeatRate = totalBuyers > 0 ? Math.round((returningBuyers / totalBuyers) * 100) : 0;

    const maxSlot = Math.max(...slotCounts);
    const peakIndex = slotCounts.indexOf(maxSlot);
    const peakHour = HOUR_SLOTS[peakIndex];
    const peakLabel =
      validOrders.length > 0
        ? `Cao điểm ${Math.max(9, peakHour)}–${Math.min(22, peakHour + 2)}h`
        : 'Chưa có lượt đặt';

    return {
      slotCounts,
      peakLabel,
      kgSaved,
      repeatRate,
    };
  }, [ordersQuery.data]);

  const topBags = (revenueQuery.data?.topBags ?? []).slice(0, 5);
  const maxQty = Math.max(...topBags.map((b) => b.qty), 1);

  const refreshing = revenueQuery.isRefetching || ordersQuery.isRefetching;
  const refresh = () => Promise.all([revenueQuery.refetch(), ordersQuery.refetch()]);

  return (
    <Screen
      bg={colors.bg}
      scroll
      header={<TopAppBar title="Thống kê" />}
      contentStyle={{ paddingTop: 4, paddingBottom: 24, gap: 14 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={refresh}
          tintColor={colors.primary500}
          colors={[colors.primary500]}
        />
      }
    >
      {revenueQuery.isLoading || ordersQuery.isLoading ? (
        <Loading style={{ minHeight: 220 }} />
      ) : null}

      {revenueQuery.isError ? (
        <Card style={{ alignItems: 'center', gap: 12, paddingVertical: 24 }}>
          <Text variant="bodyS" color={colors.error} center>
            {errorMessage(revenueQuery.error)}
          </Text>
          <Button label="Thử lại" size="S" variant="secondary" full={false} onPress={refresh} />
        </Card>
      ) : null}

      {!revenueQuery.isLoading && !revenueQuery.isError ? (
        <>
          <Card style={{ padding: 16, gap: 10, borderWidth: 0, ...shadow.card }}>
            <Row between>
              <Text variant="bodyMedium">Lượt đặt theo giờ</Text>
              <Text variant="captionMedium" color={colors.accent500}>
                {stats.peakLabel}
              </Text>
            </Row>

            <View
              style={{ height: CHART_HEIGHT, width: '100%' }}
              onLayout={(e) => setChartWidth(e.nativeEvent.layout.width)}
            >
              <HourlyLineChart counts={stats.slotCounts} width={chartWidth} />
            </View>

            <Row between>
              {HOUR_LABELS.map((label) => (
                <Text key={label} variant="caption" color={colors.textTertiary}>
                  {label}
                </Text>
              ))}
            </Row>
          </Card>

          <Card style={{ padding: 16, gap: 12, borderWidth: 0, ...shadow.card }}>
            <Text variant="bodyMedium">Túi bán chạy nhất</Text>
            {topBags.length === 0 ? (
              <Text variant="bodyS" color={colors.textSecondary}>
                Chưa có dữ liệu túi bán chạy trong 30 ngày qua.
              </Text>
            ) : (
              topBags.map((bag, index) => {
                const pct = Math.max(6, Math.round((bag.qty / maxQty) * 100));
                return (
                  <View key={`${bag.title}-${index}`} style={{ gap: 6 }}>
                    <Row gap={8}>
                      <Text variant="bodySMedium" color={colors.primary500}>
                        {index + 1}
                      </Text>
                      <Text variant="bodyS" numberOfLines={1} style={{ flex: 1 }}>
                        {bag.title}
                      </Text>
                      <Text variant="bodySMedium">{bag.qty} túi</Text>
                    </Row>
                    <View
                      style={{
                        height: 6,
                        width: '100%',
                        borderRadius: 3,
                        backgroundColor: colors.border,
                        overflow: 'hidden',
                      }}
                    >
                      <View
                        style={{
                          height: 6,
                          width: `${pct}%`,
                          borderRadius: 3,
                          backgroundColor: colors.primary500,
                        }}
                      />
                    </View>
                  </View>
                );
              })
            )}
          </Card>

          <Row gap={14}>
            <Card
              style={{
                flex: 1,
                padding: 14,
                gap: 6,
                borderWidth: 0,
                ...shadow.card,
              }}
            >
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  backgroundColor: colors.primary50,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Leaf size={18} color={colors.primary500} strokeWidth={2} />
              </View>
              <Text variant="h2">{num(stats.kgSaved)} kg</Text>
              <Text variant="caption" color={colors.textSecondary}>
                Đồ ăn đã cứu
              </Text>
            </Card>

            <Card
              style={{
                flex: 1,
                padding: 14,
                gap: 6,
                borderWidth: 0,
                ...shadow.card,
              }}
            >
              <View
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  backgroundColor: colors.accent50,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Users size={18} color={colors.accent500} strokeWidth={2} />
              </View>
              <Text variant="h2">{stats.repeatRate}%</Text>
              <Text variant="caption" color={colors.textSecondary}>
                Khách quay lại
              </Text>
            </Card>
          </Row>
        </>
      ) : null}
    </Screen>
  );
}

