import { useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, Gift, Share2, Trophy } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { Campaign, CampaignSummary, ImpactBadge, ImpactChallenge, ImpactSummary, Order } from '@/api/types';
import { Button, Card, Chip, Input, LinkText, Loading, Row, Screen, Text } from '@/components/ui';
import { ProgressBar } from '@/components/impact/ProgressBar';
import { colors, radius } from '@/theme';
import { money, num } from '@/utils/format';

type ImpactPeriod = 'week' | 'month' | 'year' | 'all';
type ImpactTotals = { kg: number; co2: number; bags: number; saved: number };
type ChartPoint = { label: string; kg: number };

function sumOrders(orders: Order[]): ImpactTotals {
  return orders.reduce((totals, order) => ({
    kg: totals.kg + (order.bag?.weightKg ?? 1) * order.qty,
    co2: totals.co2 + (order.bag?.weightKg ?? 1) * order.qty * 2.5,
    bags: totals.bags + order.qty,
    saved: totals.saved + Math.max(0, ((order.bag?.originalPrice ?? order.bag?.price ?? 0) - (order.bag?.price ?? 0)) * order.qty),
  }), { kg: 0, co2: 0, bags: 0, saved: 0 });
}

function ordersInRange(orders: Order[], start: Date, end: Date) {
  return orders.filter((order) => {
    if (order.status !== 'completed' || !order.completedAt) return false;
    const date = new Date(order.completedAt);
    return date >= start && date < end;
  });
}

function monthStart(offset: number) {
  const date = new Date();
  return new Date(date.getFullYear(), date.getMonth() + offset, 1);
}

function getChartPoints(period: ImpactPeriod, orders: Order[], fallback: ImpactSummary['monthly']): ChartPoint[] {
  const now = new Date();
  if (period === 'week') {
    const start = new Date(now);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    start.setHours(0, 0, 0, 0);
    return Array.from({ length: 7 }, (_, index) => {
      const dayStart = new Date(start);
      dayStart.setDate(dayStart.getDate() + index);
      const nextDay = new Date(dayStart);
      nextDay.setDate(nextDay.getDate() + 1);
      return { label: `T${index + 2 > 7 ? 'CN' : index + 2}`, kg: sumOrders(ordersInRange(orders, dayStart, nextDay)).kg };
    });
  }
  if (period === 'month') {
    const start = monthStart(-6);
    return Array.from({ length: 6 }, (_, index) => {
      const current = new Date(start.getFullYear(), start.getMonth() + index, 1);
      const next = new Date(current.getFullYear(), current.getMonth() + 1, 1);
      return {
        label: `T${current.getMonth() + 1}`,
        kg: sumOrders(ordersInRange(orders, current, next)).kg,
      };
    });
  }
  if (period === 'year') {
    const year = now.getFullYear();
    return Array.from({ length: 12 }, (_, month) => {
      const start = new Date(year, month, 1);
      const end = new Date(year, month + 1, 1);
      return { label: `T${month + 1}`, kg: sumOrders(ordersInRange(orders, start, end)).kg };
    });
  }
  if (orders.length > 0) {
    const byMonth = new Map<string, number>();
    for (const order of orders) {
      if (order.status !== 'completed' || !order.completedAt) continue;
      const date = new Date(order.completedAt);
      const key = `${date.getFullYear()}-${String(date.getMonth()).padStart(2, '0')}`;
      byMonth.set(key, (byMonth.get(key) ?? 0) + (order.bag?.weightKg ?? 1) * order.qty);
    }
    return [...byMonth.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .slice(-6)
      .map(([key, kg]) => ({ label: `T${Number(key.split('-')[1]) + 1}`, kg }));
  }
  return fallback.map((item) => ({ label: item.month, kg: item.kg }));
}

function SectionError({ label, message, retry }: { label: string; message: string; retry: () => void }) {
  return (
    <Card style={{ gap: 10 }}>
      <Text variant="bodySMedium">{label}</Text>
      <Text variant="caption" color={colors.error}>{message}</Text>
      <Button label="Thử lại" size="S" variant="secondary" onPress={retry} />
    </Card>
  );
}

export default function Impact() {
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
  const [meals, setMeals] = useState('1');
  const [message, setMessage] = useState('');
  const [period, setPeriod] = useState<ImpactPeriod>('month');
  const queryClient = useQueryClient();

  const impactQuery = useQuery({
    queryKey: ['buyer-impact'],
    queryFn: async () => (await api.get<ImpactSummary>('/impact')).data,
  });
  const ordersQuery = useQuery({
    queryKey: ['buyer-orders'],
    queryFn: async () => (await api.get<Order[]>('/orders')).data,
  });
  const badgesQuery = useQuery({
    queryKey: ['impact-badges'],
    queryFn: async () => (await api.get<ImpactBadge[]>('/impact/badges')).data,
  });
  const challengesQuery = useQuery({
    queryKey: ['impact-challenges'],
    queryFn: async () => (await api.get<ImpactChallenge[]>('/impact/challenges')).data,
  });
  const campaignsQuery = useQuery({
    queryKey: ['campaigns'],
    queryFn: async () => (await api.get<Campaign[]>('/campaigns')).data,
  });
  const campaignSummaryQuery = useQuery({
    queryKey: ['campaigns-summary'],
    queryFn: async () => (await api.get<CampaignSummary>('/campaigns/summary')).data,
  });

  const donationMutation = useMutation({
    mutationFn: async ({ campaignId, count, note }: { campaignId: string; count: number; note: string }) => {
      await api.post(`/campaigns/${campaignId}/donate`, { meals: count, message: note });
    },
    onSuccess: async () => {
      setSelectedCampaign(null);
      setMeals('1');
      setMessage('');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['buyer-impact'] }),
        queryClient.invalidateQueries({ queryKey: ['impact-badges'] }),
        queryClient.invalidateQueries({ queryKey: ['impact-challenges'] }),
        queryClient.invalidateQueries({ queryKey: ['campaigns'] }),
        queryClient.invalidateQueries({ queryKey: ['campaigns-summary'] }),
      ]);
      Alert.alert('Cảm ơn bạn đã sẻ chia!', 'Khoản quyên góp suất ăn của bạn đã được ghi nhận.');
    },
    onError: (error) => Alert.alert('Không thể quyên góp', errorMessage(error)),
  });

  const queries = [impactQuery, ordersQuery, badgesQuery, challengesQuery, campaignsQuery, campaignSummaryQuery];
  const refreshing = queries.some((query) => query.isRefetching);
  const refresh = () => Promise.all(queries.map((query) => query.refetch()));
  const mealCount = Number(meals);
  const canDonate = Number.isInteger(mealCount) && mealCount > 0 && !!selectedCampaign;
  const mealPrice = campaignSummaryQuery.data?.mealPrice ?? 25000;
  const completedOrders = useMemo(() => (ordersQuery.data ?? []).filter((order) => order.status === 'completed'), [ordersQuery.data]);
  const previousMonth = monthStart(-1);
  const monthLabel = `Tháng ${previousMonth.getMonth() + 1}`;
  const yearLabel = `Năm ${new Date().getFullYear()}`;
  const periodTotals = useMemo<ImpactTotals>(() => {
    const now = new Date();
    if (period === 'all' && impactQuery.data) {
      return {
        kg: impactQuery.data.impact.kgSaved,
        co2: impactQuery.data.impact.co2,
        bags: impactQuery.data.impact.bagsSaved,
        saved: impactQuery.data.impact.moneySaved,
      };
    }
    let start: Date;
    let end: Date;
    if (period === 'week') {
      start = new Date(now);
      start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
      start.setHours(0, 0, 0, 0);
      end = new Date(start);
      end.setDate(end.getDate() + 7);
    } else if (period === 'month') {
      start = monthStart(-1);
      end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
    } else {
      start = new Date(now.getFullYear(), 0, 1);
      end = new Date(now.getFullYear() + 1, 0, 1);
    }
    return sumOrders(ordersInRange(ordersQuery.data ?? [], start, end));
  }, [impactQuery.data, ordersQuery.data, period]);
  const chartPoints = getChartPoints(period, completedOrders, impactQuery.data?.monthly ?? []);

  return (
    <>
      <Screen
        scroll
        contentStyle={{ paddingTop: 16, paddingBottom: 24, gap: 20 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary500} colors={[colors.primary500]} />}
      >
        <View style={{ gap: 4 }}>
          <Text variant="h1">Tác động của bạn</Text>
          <Text variant="bodyS" color={colors.textSecondary}>Mỗi túi được giải cứu đều tạo nên khác biệt.</Text>
        </View>

        <Row gap={6}>
          <Chip label="Tuần" selected={period === 'week'} onPress={() => setPeriod('week')} style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 8 }} />
          <Chip label={monthLabel} selected={period === 'month'} onPress={() => setPeriod('month')} style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 8 }} />
          <Chip label={yearLabel} selected={period === 'year'} onPress={() => setPeriod('year')} style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 8 }} />
          <Chip label="Tất cả" selected={period === 'all'} onPress={() => setPeriod('all')} style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 8 }} />
        </Row>

        {queries.some((query) => query.isLoading) ? <Loading style={{ minHeight: 160 }} /> : null}
        {impactQuery.isError ? (
          <SectionError label="Chưa tải được số liệu tác động" message={errorMessage(impactQuery.error)} retry={() => impactQuery.refetch()} />
        ) : null}
        {ordersQuery.isError ? (
          <SectionError label="Chưa tải được lịch sử tác động theo thời gian" message={errorMessage(ordersQuery.error)} retry={() => ordersQuery.refetch()} />
        ) : null}
        {campaignSummaryQuery.isError ? (
          <SectionError label="Chưa tải được số liệu quyên góp" message={errorMessage(campaignSummaryQuery.error)} retry={() => campaignSummaryQuery.refetch()} />
        ) : null}

        {impactQuery.data ? (
          <>
            <Card style={{ gap: 16, backgroundColor: colors.primary500, borderColor: colors.primary500 }}>
              <View style={{ gap: 2 }}>
                <Text variant="bodyS" color={colors.onPrimary}>Đồ ăn đã giải cứu</Text>
                <Text variant="h1" color={colors.onPrimary}>{num(periodTotals.kg)} kg</Text>
                <Text variant="caption" color={colors.onPrimary}>≈ {Math.round(periodTotals.kg * 2)} bữa ăn không bị bỏ phí</Text>
              </View>
              <Row gap={8}>
                {[
                  { value: `${num(periodTotals.co2)} kg`, label: 'CO₂ giảm' },
                  { value: String(periodTotals.bags), label: 'túi đã cứu' },
                  { value: money(periodTotals.saved), label: 'đã tiết kiệm' },
                ].map((stat) => (
                  <View key={stat.label} style={{ flex: 1, minHeight: 74, justifyContent: 'center', gap: 3, paddingHorizontal: 10, borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.2)' }}>
                    <Text variant="bodySMedium" color={colors.onPrimary}>{stat.value}</Text>
                    <Text variant="caption" color={colors.onPrimary}>{stat.label}</Text>
                  </View>
                ))}
              </Row>
            </Card>

            <Card style={{ gap: 12 }}>
              <Row between>
                <Text variant="bodySMedium">Đồ ăn đã cứu (kg)</Text>
                <Text variant="captionMedium" color={colors.primary700}>{period === 'month' ? monthLabel : period === 'year' ? yearLabel : period === 'week' ? 'Tuần này' : 'Tất cả'}</Text>
              </Row>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={{ height: 128, minWidth: 318, flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
                  {chartPoints.map((point, index) => {
                    const max = Math.max(...chartPoints.map((item) => item.kg), 1);
                    return (
                      <View key={`${point.label}-${index}`} style={{ width: 42, height: 128, alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
                        <Text variant="caption" color={colors.textSecondary}>{num(point.kg)}</Text>
                        <View style={{ width: '100%', height: Math.max(8, (point.kg / max) * 84), borderRadius: radius.sm, backgroundColor: index === chartPoints.length - 1 ? colors.primary500 : colors.primary50 }} />
                        <Text variant="caption" color={colors.textTertiary}>{point.label}</Text>
                      </View>
                    );
                  })}
                </View>
              </ScrollView>
            </Card>

            {(() => {
              const points = impactQuery.data.points;
              const rank = points >= 2000 ? 'Vàng' : points >= 1000 ? 'Bạc' : 'Đồng';
              const next = points >= 2000 ? 5000 : points >= 1000 ? 2000 : 1000;
              const nextRank = points >= 2000 ? 'Kim cương' : points >= 1000 ? 'Vàng' : 'Bạc';
              return (
                <Card style={{ gap: 10 }}>
                  <Row gap={10}>
                    <View style={{ width: 42, height: 42, borderRadius: radius.pill, backgroundColor: colors.accent50, alignItems: 'center', justifyContent: 'center' }}>
                      <Trophy size={22} color={colors.accent500} />
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text variant="bodySMedium">Người giải cứu {rank}</Text>
                      <Text variant="caption" color={colors.textSecondary}>{points.toLocaleString('vi-VN')} / {next.toLocaleString('vi-VN')} điểm lên hạng {nextRank}</Text>
                    </View>
                  </Row>
                  <ProgressBar value={points} goal={next} color={colors.accent500} />
                  <Text variant="caption" color={colors.textTertiary}>Hạng thành viên được minh họa theo mốc điểm; API hiện chỉ trả điểm tích lũy.</Text>
                </Card>
              );
            })()}

            <View style={{ gap: 10 }}>
              <Text variant="h3">Tiếp tục hành trình xanh</Text>
              <Row gap={8}>
                <Button label={`Huy hiệu${badgesQuery.data ? ` (${badgesQuery.data.filter((badge) => badge.unlocked).length}/20)` : ''}`} size="S" variant="secondary" icon={Award} full={false} style={{ flex: 1, paddingHorizontal: 8 }} onPress={() => router.push('/buyer/impact-badges')} />
                <Button label="Thử thách" size="S" variant="secondary" icon={Trophy} full={false} style={{ flex: 1, paddingHorizontal: 8 }} onPress={() => router.push('/buyer/impact-challenges')} />
              </Row>
              <Row gap={8}>
                <Button label="Bảng xếp hạng" size="S" variant="secondary" icon={Trophy} full={false} style={{ flex: 1, paddingHorizontal: 8 }} onPress={() => router.push('/buyer/impact-leaderboard')} />
                <Button label="Chia sẻ thành tích" size="S" variant="secondary" icon={Share2} full={false} style={{ flex: 1, paddingHorizontal: 8 }} onPress={() => router.push('/buyer/impact-share')} />
              </Row>
              <Row gap={8}>
                <Button label="Lịch sử điểm" size="S" variant="secondary" full={false} style={{ flex: 1, paddingHorizontal: 8 }} onPress={() => router.push('/buyer/points-history')} />
                <Button label="Đổi điểm lấy quà" size="S" variant="secondary" icon={Gift} full={false} style={{ flex: 1, paddingHorizontal: 8 }} onPress={() => router.push('/buyer/impact-rewards')} />
              </Row>
            </View>
          </>
        ) : null}

        {badgesQuery.isError ? (
          <SectionError label="Chưa tải được huy hiệu" message={errorMessage(badgesQuery.error)} retry={() => badgesQuery.refetch()} />
        ) : null}
        {challengesQuery.isError ? (
          <SectionError label="Chưa tải được thử thách" message={errorMessage(challengesQuery.error)} retry={() => challengesQuery.refetch()} />
        ) : null}

        {campaignSummaryQuery.data ? (
          <Card style={{ gap: 8, backgroundColor: colors.accent50, borderColor: colors.accent50 }}>
            <Text variant="h3">Lan tỏa yêu thương</Text>
            <Text variant="bodyS" color={colors.textSecondary}>
              Bạn đã đóng góp {campaignSummaryQuery.data.myMeals.toLocaleString('vi-VN')} suất ăn. Cộng đồng đã sẻ chia {campaignSummaryQuery.data.communityMeals.toLocaleString('vi-VN')} suất.
            </Text>
            <Text variant="caption" color={colors.textSecondary}>Mỗi suất ăn: {money(campaignSummaryQuery.data.mealPrice)}</Text>
          </Card>
        ) : null}

        {campaignsQuery.isError ? (
          <SectionError label="Chưa tải được chiến dịch" message={errorMessage(campaignsQuery.error)} retry={() => campaignsQuery.refetch()} />
        ) : null}
        {campaignsQuery.data ? (
          <View style={{ gap: 12 }}>
            <Row between>
              <Text variant="h3">Chiến dịch cộng đồng</Text>
              <LinkText variant="bodySMedium" onPress={() => router.push('/buyer/donation')}>Quyên góp</LinkText>
            </Row>
            {campaignsQuery.data.length === 0 ? (
              <Card style={{ alignItems: 'center', paddingVertical: 24 }}>
                <Text variant="bodyS" color={colors.textSecondary}>Hiện chưa có chiến dịch nào.</Text>
              </Card>
            ) : campaignsQuery.data.map((campaign) => (
              <Card key={campaign._id} style={{ gap: 10 }}>
                <View style={{ gap: 3 }}>
                  <Text variant="bodySMedium">{campaign.title}</Text>
                  {campaign.organization ? <Text variant="caption" color={colors.textSecondary}>{campaign.organization}</Text> : null}
                  {campaign.description ? <Text variant="caption" color={colors.textSecondary}>{campaign.description}</Text> : null}
                </View>
                <ProgressBar value={campaign.raisedMeals} goal={campaign.goalMeals} />
                <Row between>
                  <Text variant="caption" color={colors.textSecondary}>{campaign.raisedMeals.toLocaleString('vi-VN')} / {campaign.goalMeals.toLocaleString('vi-VN')} suất</Text>
                  <Text variant="caption" color={colors.textSecondary}>{campaign.donors} người góp</Text>
                </Row>
                <Button label="Quyên góp suất ăn" size="S" onPress={() => setSelectedCampaign(campaign)} />
              </Card>
            ))}
          </View>
        ) : null}
      </Screen>

      <Modal visible={!!selectedCampaign} transparent animationType="fade" onRequestClose={() => setSelectedCampaign(null)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1, justifyContent: 'center', padding: 20, backgroundColor: colors.overlay }}
        >
          <Card style={{ gap: 16 }}>
            <View style={{ gap: 4 }}>
              <Text variant="h3">Quyên góp suất ăn</Text>
              <Text variant="bodyS" color={colors.textSecondary}>{selectedCampaign?.title}</Text>
            </View>
            <Input
              label="Số suất ăn"
              value={meals}
              onChangeText={setMeals}
              keyboardType="number-pad"
              placeholder="Nhập số suất"
            />
            <Input
              label="Lời nhắn (không bắt buộc)"
              value={message}
              onChangeText={setMessage}
              placeholder="Gửi lời chúc đến người nhận"
              multiline
            />
            <Text variant="bodySMedium" color={colors.primary700}>
              Tổng đóng góp: {money((Number(meals) || 0) * mealPrice)}
            </Text>
            <Button
              label="Xác nhận quyên góp"
              loading={donationMutation.isPending}
              disabled={!canDonate}
              onPress={() => selectedCampaign && donationMutation.mutate({ campaignId: selectedCampaign._id, count: mealCount, note: message.trim() })}
            />
            <Pressable disabled={donationMutation.isPending} onPress={() => setSelectedCampaign(null)} style={{ alignItems: 'center', paddingVertical: 4 }}>
              <Text variant="bodySMedium" color={colors.textSecondary}>Để sau</Text>
            </Pressable>
          </Card>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}
