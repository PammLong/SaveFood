import { Image, Pressable, View } from 'react-native';
import { Image as ImageIcon } from 'lucide-react-native';
import type { Campaign } from '@/api/types';
import { imageUrl } from '@/api/client';
import { Row, Text } from '@/components/ui';
import { ProgressBar } from '@/components/impact/ProgressBar';
import { colors, radius, shadow } from '@/theme';
import { campaignDaysRemaining } from '@/utils/campaigns';

export function CampaignImage({ campaign, aspectRatio = 2.5, caption }: { campaign: Campaign; aspectRatio?: number; caption?: string }) {
  const uri = imageUrl(campaign.image);
  return (
    <View style={{ width: '100%', aspectRatio, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      {uri ? (
        <Image source={{ uri }} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
      ) : (
        <>
          <ImageIcon size={24} color={colors.primary500} />
          <Text variant="caption" color={colors.primary700} numberOfLines={1} style={{ maxWidth: '90%', marginTop: 6 }}>
            {caption ?? `Ảnh: ${campaign.title}`}
          </Text>
        </>
      )}
    </View>
  );
}

export function CampaignCard({ campaign, onPress }: { campaign: Campaign; onPress: () => void }) {
  const days = campaignDaysRemaining(campaign.endsAt);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', ...shadow.card },
        pressed && { opacity: 0.94 },
      ]}
    >
      <CampaignImage campaign={campaign} />
      <View style={{ gap: 8, padding: 14 }}>
        <Text variant="bodySMedium" numberOfLines={2}>{campaign.title}</Text>
        {campaign.organization ? (
          <Row gap={6}>
            <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.primary500 }} />
            <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>{campaign.organization}</Text>
          </Row>
        ) : null}
        <ProgressBar value={campaign.raisedMeals} goal={campaign.goalMeals} />
        <Row between gap={8}>
          <Text variant="captionMedium" color={colors.primary500}>
            {campaign.raisedMeals.toLocaleString('vi-VN')} / {campaign.goalMeals.toLocaleString('vi-VN')} suất
          </Text>
          <Text variant="caption" color={colors.textSecondary}>
            {days === null ? 'Đang gây quỹ' : days === 0 ? 'Còn hôm nay' : `Còn ${days} ngày`}
          </Text>
        </Row>
      </View>
    </Pressable>
  );
}
