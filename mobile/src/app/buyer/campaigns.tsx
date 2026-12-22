import { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { api, errorMessage } from '@/api/client';
import type { Campaign } from '@/api/types';
import { CampaignCard } from '@/components/donation/CampaignCard';
import { Button, Card, Chip, Loading, Screen, Text, TopAppBar } from '@/components/ui';
import { colors } from '@/theme';
import { campaignCategory, type CampaignCategory } from '@/utils/campaigns';

const FILTERS: Array<'Tất cả' | CampaignCategory> = ['Tất cả', 'Người già', 'Trẻ em', 'Bệnh viện', 'Cộng đồng'];

export default function CampaignList() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('Tất cả');
  const campaignsQuery = useQuery({
    queryKey: ['campaigns'],
    queryFn: async () => (await api.get<Campaign[]>('/campaigns')).data,
  });
  const campaigns = campaignsQuery.data ?? [];
  const visibleCampaigns = useMemo(
    () => campaigns.filter((campaign) => filter === 'Tất cả' || campaignCategory(campaign) === filter),
    [campaigns, filter],
  );
  const refresh = () => void campaignsQuery.refetch();

  return (
    <Screen
      scroll
      header={<TopAppBar title="Chiến dịch quyên góp" onBack={() => router.back()} />}
      contentStyle={{ paddingTop: 4, paddingBottom: 24, gap: 14 }}
      refreshControl={<RefreshControl refreshing={campaignsQuery.isRefetching} onRefresh={refresh} tintColor={colors.primary500} />}
    >
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {FILTERS.map((item) => <Chip key={item} label={item} selected={filter === item} onPress={() => setFilter(item)} />)}
      </ScrollView>

      {campaignsQuery.isLoading ? <Loading style={{ minHeight: 180 }} /> : null}
      {campaignsQuery.isError ? (
        <Card style={{ gap: 8, alignItems: 'center' }}>
          <Text variant="caption" color={colors.error} center>{errorMessage(campaignsQuery.error)}</Text>
          <Button label="Thử lại" size="S" onPress={refresh} />
        </Card>
      ) : null}
      {campaignsQuery.data && visibleCampaigns.length === 0 ? (
        <Card style={{ alignItems: 'center', gap: 6, paddingVertical: 28 }}>
          <Text variant="bodySMedium">Chưa có chiến dịch phù hợp</Text>
          <Text variant="caption" color={colors.textSecondary} center>Hãy chọn nhóm khác để xem thêm chiến dịch.</Text>
        </Card>
      ) : null}
      <View style={{ gap: 14 }}>
        {visibleCampaigns.map((campaign) => (
          <CampaignCard
            key={campaign._id}
            campaign={campaign}
            onPress={() => router.push({ pathname: '/buyer/campaign-detail', params: { campaignId: campaign._id } })}
          />
        ))}
      </View>
      {campaignsQuery.data ? (
        <Text variant="caption" color={colors.textTertiary}>Nhóm chiến dịch được phân loại tạm trên thiết bị theo nội dung; API hiện chưa có trường danh mục.</Text>
      ) : null}
    </Screen>
  );
}
