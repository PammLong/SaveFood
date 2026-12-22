import { useMemo } from 'react';
import { Pressable, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { HeartHandshake } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { Campaign, CampaignSummary } from '@/api/types';
import { CampaignCard } from '@/components/donation/CampaignCard';
import { DonationBottomNav } from '@/components/donation/DonationBottomNav';
import { Button, Card, LinkText, Loading, Row, Screen, Text } from '@/components/ui';
import { colors, radius } from '@/theme';
import { money } from '@/utils/format';

const QUICK_MEALS = [1, 3, 5];

export default function DonationLanding() {
  const campaignsQuery = useQuery({
    queryKey: ['campaigns'],
    queryFn: async () => (await api.get<Campaign[]>('/campaigns')).data,
  });
  const summaryQuery = useQuery({
    queryKey: ['campaigns-summary'],
    queryFn: async () => (await api.get<CampaignSummary>('/campaigns/summary')).data,
  });
  const featuredCampaign = useMemo(() => campaignsQuery.data?.[0], [campaignsQuery.data]);
  const refresh = () => void Promise.all([campaignsQuery.refetch(), summaryQuery.refetch()]);
  const mealPrice = summaryQuery.data?.mealPrice;

  const openDonate = (meals: number) => {
    if (!featuredCampaign) return;
    router.push({ pathname: '/buyer/donate', params: { campaignId: featuredCampaign._id, meals: String(meals) } });
  };

  return (
    <Screen
      scroll
      edges={['top']}
      footer={<DonationBottomNav />}
      contentStyle={{ paddingTop: 8, paddingBottom: 18, gap: 18 }}
      refreshControl={<RefreshControl refreshing={campaignsQuery.isRefetching || summaryQuery.isRefetching} onRefresh={refresh} tintColor={colors.primary500} />}
    >
      <Text variant="h1">Chia sẻ yêu thương</Text>

      <Card style={{ minHeight: 138, justifyContent: 'center', gap: 10, padding: 18, backgroundColor: colors.primary500, borderColor: colors.primary500 }}>
        <Row gap={12}>
          <View style={{ width: 52, height: 52, borderRadius: radius.pill, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
            <HeartHandshake size={26} color={colors.primary500} />
          </View>
          <View style={{ flex: 1, gap: 1 }}>
            <Text variant="caption" color={colors.onPrimary}>Bạn đã quyên góp</Text>
            <Text variant="h2" color={colors.onPrimary}>
              {summaryQuery.data ? `${summaryQuery.data.myMeals.toLocaleString('vi-VN')} suất ăn` : summaryQuery.isLoading ? 'Đang tải…' : '—'}
            </Text>
          </View>
        </Row>
        <Text variant="bodyS" color={colors.onPrimary}>
          {summaryQuery.data
            ? `Tương đương ${summaryQuery.data.myMeals.toLocaleString('vi-VN')} người được ăn một bữa no. Cảm ơn bạn!`
            : 'Mỗi suất ăn bạn sẻ chia đều tạo nên khác biệt.'}
        </Text>
      </Card>

      {summaryQuery.isError ? (
        <Card style={{ gap: 6, backgroundColor: colors.errorBg, borderColor: colors.errorBg }}>
          <Text variant="bodySMedium">Chưa tải được tổng số suất đã quyên góp</Text>
          <Text variant="caption" color={colors.error}>{errorMessage(summaryQuery.error)}</Text>
        </Card>
      ) : null}

      <View style={{ gap: 10 }}>
        <Text variant="h3">Quyên góp nhanh</Text>
        <Row between gap={8}>
          {QUICK_MEALS.map((meals) => (
            <Pressable
              key={meals}
              accessibilityRole="button"
              accessibilityLabel={`Quyên góp ${meals} suất ăn`}
              disabled={!featuredCampaign}
              onPress={() => openDonate(meals)}
              style={({ pressed }) => ({
                flex: 1,
                minHeight: 72,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 1,
                borderRadius: radius.lg,
                borderWidth: 1,
                borderColor: meals === 3 ? colors.primary500 : colors.border,
                backgroundColor: meals === 3 ? colors.primary50 : colors.surface,
                opacity: !featuredCampaign ? 0.5 : pressed ? 0.8 : 1,
              })}
            >
              <Text variant="bodySMedium" color={meals === 3 ? colors.primary700 : colors.text}>{meals} suất</Text>
              <Text variant="caption" color={colors.textSecondary}>{mealPrice ? money(mealPrice * meals) : '—'}</Text>
            </Pressable>
          ))}
        </Row>
        {campaignsQuery.isError ? <Text variant="caption" color={colors.error}>{errorMessage(campaignsQuery.error)}</Text> : null}
      </View>

      <View style={{ gap: 12 }}>
        <Row between>
          <Text variant="h3">Chiến dịch nổi bật</Text>
          <LinkText variant="bodySMedium" onPress={() => router.push('/buyer/campaigns')}>Xem tất cả</LinkText>
        </Row>
        {campaignsQuery.isLoading ? <Loading style={{ minHeight: 120 }} /> : null}
        {campaignsQuery.data && campaignsQuery.data.length === 0 ? (
          <Card style={{ alignItems: 'center', gap: 5, paddingVertical: 24 }}>
            <Text variant="bodySMedium">Chưa có chiến dịch nào</Text>
            <Text variant="caption" color={colors.textSecondary} center>Hãy quay lại sau để khám phá các chiến dịch cộng đồng.</Text>
          </Card>
        ) : null}
        {featuredCampaign ? (
          <CampaignCard campaign={featuredCampaign} onPress={() => router.push({ pathname: '/buyer/campaign-detail', params: { campaignId: featuredCampaign._id } })} />
        ) : null}
        {campaignsQuery.data && campaignsQuery.data.length > 1 ? (
          <Button label="Xem tất cả chiến dịch" size="S" variant="secondary" onPress={() => router.push('/buyer/campaigns')} />
        ) : null}
      </View>
      <Text variant="caption" color={colors.textTertiary}>Mỗi suất ăn: {mealPrice ? money(mealPrice) : 'đang cập nhật'} · Số liệu lấy từ máy chủ</Text>
    </Screen>
  );
}
