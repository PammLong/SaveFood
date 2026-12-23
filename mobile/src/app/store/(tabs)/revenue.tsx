import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import {
  BarChart3,
  ChevronRight,
  CircleDollarSign,
  ShoppingBag,
  Star,
} from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { Review, StoreRevenue, StoreWithdrawal } from '@/api/types';
import { Button, Card, Chip, Loading, Row, Screen, Text } from '@/components/ui';
import { colors, fonts, radius, shadow } from '@/theme';
import { money } from '@/utils/format';

type PeriodKey = 'week' | 'month' | 'year';

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const;

function weekdayIndex(isoDate: string) {
  const day = new Date(isoDate).getDay();
  return day === 0 ? 6 : day - 1;
}

export default function StoreRevenueScreen() {
  const currentMonth = new Date().getMonth() + 1;
  const [period, setPeriod] = useState<PeriodKey>('month');

  const days = period === 'week' ? 7 : period === 'month' ? 30 : 365;
  const fetchDays = period === 'year' ? 365 : days * 2;

  const revenueQuery = useQuery({
    queryKey: ['store-revenue', fetchDays],
    queryFn: async () =>
      (await api.get<StoreRevenue>('/stores/mine/revenue', { params: { days: fetchDays } })).data,
  });

  const reviewsQuery = useQuery({
    queryKey: ['store-reviews'],
    queryFn: async () => (await api.get<Review[]>('/stores/mine/reviews')).data,
  });

  const withdrawalsQuery = useQuery({
    queryKey: ['store-withdrawals'],
    queryFn: async () => (await api.get<StoreWithdrawal[]>('/stores/mine/withdrawals')).data,
  });

  const metrics = useMemo(() => {
    const allDays = revenueQuery.data?.days ?? [];
    if (period === 'year') {
      const revenue = revenueQuery.data?.total ?? 0;
      const orders = revenueQuery.data?.orders ?? 0;
      const bags = revenueQuery.data?.bags ?? 0;
      return {
        revenue,
        prevRevenue: 0,
        orders,
        bags,
        prevBags: 0,
        activeDays: allDays,
      };
    }

    const splitIndex = Math.max(0, allDays.length - days);
    const prevDays = allDays.slice(0, splitIndex);
    const activeDays = allDays.slice(splitIndex);

    const revenue = activeDays.reduce((s, d) => s + (d.revenue ?? 0), 0);
    const prevRevenue = prevDays.reduce((s, d) => s + (d.revenue ?? 0), 0);
    const orders = activeDays.reduce((s, d) => s + (d.orders ?? 0), 0);
    const prevOrders = prevDays.reduce((s, d) => s + (d.orders ?? 0), 0);
    const totalBags = revenueQuery.data?.bags ?? 0;
    const totalOrders = revenueQuery.data?.orders ?? 0;
    const avgBagsPerOrder = totalOrders > 0 ? totalBags / totalOrders : 1;

    return {
      revenue,
      prevRevenue,
      orders,
      bags: Math.round(orders * avgBagsPerOrder),
      prevBags: Math.round(prevOrders * avgBagsPerOrder),
      activeDays,
    };
  }, [revenueQuery.data, period, days]);

  const weekdayBars = useMemo(() => {
    const totals = [0, 0, 0, 0, 0, 0, 0];
    for (const day of metrics.activeDays) {
      totals[weekdayIndex(day.date)] += day.revenue ?? 0;
    }
    const maxVal = Math.max(...totals, 1);
    const peakIndex = totals.indexOf(Math.max(...totals));
    return totals.map((val, i) => ({
      label: WEEKDAYS[i],
      value: val,
      height: val > 0 ? Math.max(12, Math.round((val / maxVal) * 64)) : 12,
      isPeak: val > 0 && i === peakIndex,
    }));
  }, [metrics.activeDays]);

  const balance = revenueQuery.data?.balance ?? 0;
  const avgOrderValue = metrics.orders > 0 ? Math.round(metrics.revenue / metrics.orders) : 0;
  const revenueDelta =
    metrics.prevRevenue > 0
      ? Math.round(((metrics.revenue - metrics.prevRevenue) / metrics.prevRevenue) * 100)
      : null;
  const bagsDelta =
    metrics.prevBags > 0
      ? Math.round(((metrics.bags - metrics.prevBags) / metrics.prevBags) * 100)
      : null;

  const unrepliedCount = (reviewsQuery.data ?? []).filter((r) => !r.reply).length;

  const periodOptions: { key: PeriodKey; label: string }[] = [
    { key: 'week', label: 'Tuần' },
    { key: 'month', label: `Tháng ${currentMonth}` },
    { key: 'year', label: 'Năm' },
  ];

  const heroSubtitle =
    period === 'week'
      ? 'Doanh thu tuần này'
      : period === 'month'
        ? `Doanh thu tháng ${currentMonth}`
        : 'Doanh thu năm nay';

  const compareLabel =
    period === 'week' ? 'tuần trước' : `tháng ${currentMonth === 1 ? 12 : currentMonth - 1}`;

  const soldLabel =
    period === 'week'
      ? 'Đã bán tuần này'
      : period === 'month'
        ? 'Đã bán tháng này'
        : 'Đã bán năm nay';

  const refreshing =
    revenueQuery.isRefetching || reviewsQuery.isRefetching || withdrawalsQuery.isRefetching;
  const refresh = () =>
    Promise.all([revenueQuery.refetch(), reviewsQuery.refetch(), withdrawalsQuery.refetch()]);

  return (
    <>
      <Screen
        bg={colors.bg}
        edges={['top']}
        scroll
        contentStyle={{ paddingTop: 8, paddingBottom: 24, gap: 14 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={colors.primary500}
            colors={[colors.primary500]}
          />
        }
      >
        <Text variant="h1">Doanh thu</Text>

        <Row gap={8}>
          {periodOptions.map((item) => (
            <Chip
              key={item.key}
              label={item.label}
              selected={period === item.key}
              onPress={() => setPeriod(item.key)}
            />
          ))}
        </Row>

        {revenueQuery.isLoading ? <Loading style={{ minHeight: 220 }} /> : null}

        {revenueQuery.isError ? (
          <Card style={{ alignItems: 'center', gap: 12, paddingVertical: 24 }}>
            <Text variant="bodyS" color={colors.error} center>
              {errorMessage(revenueQuery.error)}
            </Text>
            <Button label="Thử lại" size="S" variant="secondary" full={false} onPress={refresh} />
          </Card>
        ) : null}

        {revenueQuery.data ? (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Xem thống kê chi tiết"
              onPress={() => router.push('/store/analytics')}
              style={({ pressed }) => ({
                backgroundColor: colors.primary500,
                borderRadius: radius.xl,
                padding: 18,
                gap: 4,
                opacity: pressed ? 0.94 : 1,
              })}
            >
              <Text variant="bodyS" color={colors.onPrimary} style={{ opacity: 0.85 }}>
                {heroSubtitle}
              </Text>
              <Text
                style={{
                  fontFamily: fonts.bold,
                  fontSize: 34,
                  lineHeight: 42,
                }}
                color={colors.onPrimary}
              >
                {money(metrics.revenue)}
              </Text>

              <View
                style={{
                  alignSelf: 'flex-start',
                  backgroundColor: 'rgba(255,255,255,0.2)',
                  borderRadius: radius.pill,
                  paddingHorizontal: 8,
                  paddingVertical: 2,
                }}
              >
                <Text variant="captionMedium" color={colors.onPrimary}>
                  {revenueDelta !== null
                    ? `${revenueDelta >= 0 ? '▲' : '▼'} ${Math.abs(revenueDelta)}% so với ${compareLabel}`
                    : 'Chạm để xem thống kê chi tiết ›'}
                </Text>
              </View>

              <View style={{ height: 10 }} />

              <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10, height: 90 }}>
                {weekdayBars.map((bar) => (
                  <View key={bar.label} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
                    <View
                      style={{
                        width: '100%',
                        height: bar.height,
                        borderRadius: 5,
                        backgroundColor: bar.isPeak ? colors.surface : 'rgba(255,255,255,0.45)',
                      }}
                    />
                    <Text variant="caption" color={colors.onPrimary} style={{ opacity: 0.85 }}>
                      {bar.label}
                    </Text>
                  </View>
                ))}
              </View>
            </Pressable>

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
                <Row between>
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
                    <ShoppingBag size={18} color={colors.primary500} strokeWidth={2} />
                  </View>
                  {bagsDelta !== null ? (
                    <View
                      style={{
                        borderRadius: radius.pill,
                        backgroundColor: bagsDelta >= 0 ? colors.primary50 : colors.errorBg,
                        paddingHorizontal: 8,
                        paddingVertical: 2,
                      }}
                    >
                      <Text
                        variant="captionMedium"
                        color={bagsDelta >= 0 ? colors.primary500 : colors.error}
                      >
                        {bagsDelta >= 0 ? `+${bagsDelta}%` : `${bagsDelta}%`}
                      </Text>
                    </View>
                  ) : null}
                </Row>
                <Text variant="h2">{metrics.bags} túi</Text>
                <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>
                  {soldLabel}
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
                  <CircleDollarSign size={18} color={colors.accent500} strokeWidth={2} />
                </View>
                <Text variant="h2" numberOfLines={1} adjustsFontSizeToFit>
                  {money(avgOrderValue)}
                </Text>
                <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>
                  Giá trị TB / đơn
                </Text>
              </Card>
            </Row>

            <Card
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                padding: 14,
                borderWidth: 0,
                ...shadow.card,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text variant="caption" color={colors.textSecondary}>
                  Số dư có thể rút
                </Text>
                <Text variant="h3">{money(balance)}</Text>
              </View>
              <Button
                label="Rút tiền"
                size="S"
                full={false}
                style={{ minWidth: 140 }}
                onPress={() => router.push('/store/withdraw')}
              />
            </Card>

            <Card style={{ padding: 0, borderWidth: 0, overflow: 'hidden', ...shadow.card }}>
              <Pressable
                onPress={() => router.push('/store/analytics')}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  paddingHorizontal: 14,
                  paddingVertical: 14,
                  borderBottomWidth: 1,
                  borderBottomColor: colors.border,
                  opacity: pressed ? 0.7 : 1,
                })}
              >
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    backgroundColor: colors.primary50,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <BarChart3 size={18} color={colors.primary500} strokeWidth={2} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="bodySMedium">Thống kê chi tiết</Text>
                  <Text variant="caption" color={colors.textSecondary}>
                    Khung giờ cao điểm, túi bán chạy & khách quay lại
                  </Text>
                </View>
                <ChevronRight size={18} color={colors.textTertiary} />
              </Pressable>

              <Pressable
                onPress={() => router.push('/store/reviews')}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  paddingHorizontal: 14,
                  paddingVertical: 14,
                  opacity: pressed ? 0.7 : 1,
                })}
              >
                <View
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    backgroundColor: colors.accent50,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Star size={18} color={colors.warning} fill={colors.warning} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="bodySMedium">Đánh giá từ khách</Text>
                  <Text variant="caption" color={colors.textSecondary}>
                    {unrepliedCount > 0
                      ? `${unrepliedCount} đánh giá chưa phản hồi`
                      : `${reviewsQuery.data?.length ?? 0} đánh giá`}
                  </Text>
                </View>
                <ChevronRight size={18} color={colors.textTertiary} />
              </Pressable>
            </Card>
          </>
        ) : null}
      </Screen>

    </>
  );
}
