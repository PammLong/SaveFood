import { useState } from 'react';
import { Alert, Share, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Heart, Share2, Users } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { Campaign } from '@/api/types';
import { CampaignImage } from '@/components/donation/CampaignCard';
import { Button, Card, Footer, IconButton, Loading, Row, Screen, Text } from '@/components/ui';
import { ProgressBar } from '@/components/impact/ProgressBar';
import { colors, radius } from '@/theme';
import { campaignDaysRemaining, campaignProgress } from '@/utils/campaigns';

export default function CampaignDetail() {
  const { campaignId } = useLocalSearchParams<{ campaignId?: string }>();
  const id = typeof campaignId === 'string' ? campaignId : '';
  const [favorite, setFavorite] = useState(false);
  const campaignQuery = useQuery({
    queryKey: ['campaign', id],
    enabled: !!id,
    queryFn: async () => (await api.get<Campaign>(`/campaigns/${id}`)).data,
  });
  const campaign = campaignQuery.data;
  const days = campaign ? campaignDaysRemaining(campaign.endsAt) : null;
  const percentage = campaign ? campaignProgress(campaign.raisedMeals, campaign.goalMeals) : 0;
  const share = async () => {
    if (!campaign) return;
    try {
      await Share.share({ message: `Chung tay cùng chiến dịch "${campaign.title}" trên FoodSave!` });
    } catch (error) {
      Alert.alert('Không thể chia sẻ', errorMessage(error));
    }
  };

  return (
    <Screen
      scroll
      padded={false}
      edges={['bottom']}
      contentStyle={{ paddingBottom: 16 }}
      footer={campaign ? (
        <Footer style={{ flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12, paddingBottom: 12, gap: 12 }}>
          <IconButton
            icon={Heart}
            size={24}
            color={favorite ? colors.error : colors.text}
            onPress={() => setFavorite((current) => !current)}
            style={{ width: 52, height: 52, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}
          />
          <Button
            label="Quyên góp ngay"
            full={false}
            style={{ flex: 1 }}
            onPress={() => router.push({ pathname: '/buyer/donate', params: { campaignId: campaign._id, meals: '3' } })}
          />
        </Footer>
      ) : undefined}
    >
      {campaign ? (
        <>
          <View style={{ width: '100%' }}>
            <CampaignImage campaign={campaign} aspectRatio={390 / 250} caption={`Ảnh: ${campaign.title}`} />
            <View style={{ position: 'absolute', top: 56, left: 20 }}>
              <IconButton icon={ArrowLeft} onPress={() => router.back()} bg={colors.surface} />
            </View>
            <View style={{ position: 'absolute', top: 56, right: 20 }}>
              <IconButton icon={Share2} onPress={() => void share()} bg={colors.surface} />
            </View>
          </View>
          <View style={{ paddingHorizontal: 20, paddingTop: 16, gap: 12 }}>
            <View style={{ alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.primary50 }}>
              <Text variant="captionMedium" color={colors.primary700}>{campaign.raisedMeals >= campaign.goalMeals ? 'Đã đạt mục tiêu' : 'Đang gây quỹ'}</Text>
            </View>
            <Text variant="h2">{campaign.title}</Text>
            {campaign.organization ? (
              <Row gap={8}>
                <View style={{ width: 28, height: 28, borderRadius: radius.pill, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center' }}>
                  <Heart size={15} color={colors.primary500} />
                </View>
                <Text variant="bodySMedium">{campaign.organization}</Text>
              </Row>
            ) : null}
            <Card style={{ gap: 10, backgroundColor: colors.bg, borderColor: colors.bg }}>
              <Row gap={4}>
                <Text variant="h2" color={colors.primary500}>{campaign.raisedMeals.toLocaleString('vi-VN')}</Text>
                <Text variant="bodyS" color={colors.textSecondary} style={{ flex: 1 }}> / {campaign.goalMeals.toLocaleString('vi-VN')} suất ăn</Text>
                <Text variant="bodySMedium" color={colors.primary500}>{percentage}%</Text>
              </Row>
              <ProgressBar value={campaign.raisedMeals} goal={campaign.goalMeals} />
              <Row between gap={12}>
                <Row gap={5}>
                  <Users size={15} color={colors.textSecondary} />
                  <Text variant="caption" color={colors.textSecondary}>{campaign.donors.toLocaleString('vi-VN')} người góp</Text>
                </Row>
                <Text variant="caption" color={colors.textSecondary}>
                  {days === null ? 'Đang gây quỹ' : days === 0 ? 'Còn hôm nay' : `Còn ${days} ngày`}
                </Text>
              </Row>
            </Card>
            <Text variant="h3">Câu chuyện</Text>
            <Text variant="bodyS" color={colors.textSecondary}>
              {campaign.description || 'Chiến dịch chưa có nội dung giới thiệu.'}
            </Text>
            {campaign.location ? (
              <View style={{ gap: 4 }}>
                <Text variant="bodySMedium">Khu vực hỗ trợ</Text>
                <Text variant="bodyS" color={colors.textSecondary}>{campaign.location}</Text>
              </View>
            ) : null}
          </View>
        </>
      ) : campaignQuery.isLoading ? (
        <Loading style={{ minHeight: 240 }} />
      ) : (
        <View style={{ padding: 20, gap: 10 }}>
          <Card style={{ gap: 8 }}>
            <Text variant="bodySMedium">{campaignQuery.isError ? 'Chưa tải được chiến dịch' : 'Không tìm thấy chiến dịch'}</Text>
            {campaignQuery.isError ? <Text variant="caption" color={colors.error}>{errorMessage(campaignQuery.error)}</Text> : null}
            {id ? <Button label="Thử lại" size="S" onPress={() => void campaignQuery.refetch()} /> : null}
          </Card>
        </View>
      )}
    </Screen>
  );
}
