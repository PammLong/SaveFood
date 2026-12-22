import { useMemo } from 'react';
import { Alert, Pressable, Share, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Copy, Download, Share2, X } from 'lucide-react-native';
import * as Clipboard from 'expo-clipboard';
import { api } from '@/api/client';
import type { ImpactBadge, ImpactSummary } from '@/api/types';
import { BadgeIcon } from '@/components/impact/BadgeIcon';
import { Button, Card, Loading, Screen, Text } from '@/components/ui';
import { EXTRA_BADGES } from '@/utils/impact';
import { colors, radius } from '@/theme';
import { num } from '@/utils/format';

export default function ImpactShare() {
  const { badgeId, shareTitle, shareSubtitle, shareText } = useLocalSearchParams<{
    badgeId?: string;
    shareTitle?: string;
    shareSubtitle?: string;
    shareText?: string;
  }>();
  const id = typeof badgeId === 'string' ? badgeId : '';
  const customTitle = typeof shareTitle === 'string' ? shareTitle : undefined;
  const customSubtitle = typeof shareSubtitle === 'string' ? shareSubtitle : undefined;
  const customText = typeof shareText === 'string' ? shareText : undefined;
  const impactQuery = useQuery({
    queryKey: ['buyer-impact'],
    queryFn: async () => (await api.get<ImpactSummary>('/impact')).data,
  });
  const badgesQuery = useQuery({
    queryKey: ['impact-badges'],
    queryFn: async () => (await api.get<ImpactBadge[]>('/impact/badges')).data,
  });
  const badge = useMemo(
    () => badgesQuery.data?.find((item) => item.id === id) ?? EXTRA_BADGES.find((item) => item.id === id),
    [badgesQuery.data, id],
  );
  const title = customTitle ?? (badge ? `Tôi đã đạt huy hiệu “${badge.title}”` : 'Tôi đang sống xanh cùng FoodSave!');
  const message = customText ?? (badge
    ? `${title} Cùng giải cứu thực phẩm và tạo nên những thay đổi tích cực nhé!`
    : `${title} Tôi đã giải cứu ${num(impactQuery.data?.impact.kgSaved ?? 0)} kg thực phẩm, giảm ${num(impactQuery.data?.impact.co2 ?? 0)} kg CO₂.`);

  const share = async () => {
    try {
      await Share.share({ message });
    } catch (error) {
      Alert.alert('Không thể chia sẻ', error instanceof Error ? error.message : 'Vui lòng thử lại.');
    }
  };
  const copy = async () => {
    try {
      await Clipboard.setStringAsync(message);
      Alert.alert('Đã sao chép', 'Nội dung thành tích đã được sao chép.');
    } catch (error) {
      Alert.alert('Không thể sao chép', error instanceof Error ? error.message : 'Vui lòng thử lại.');
    }
  };

  return (
    <Screen
      padded={false}
      bg="#101B16"
      header={
        <View style={{ height: 48, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable onPress={() => router.back()} accessibilityLabel="Quay lại" hitSlop={8} style={{ width: 40, height: 40, justifyContent: 'center' }}>
            <ArrowLeft size={23} color={colors.onPrimary} />
          </Pressable>
          <Text variant="bodySMedium" color={colors.onPrimary}>Chia sẻ thành tích</Text>
          <Pressable onPress={() => router.back()} accessibilityLabel="Đóng" hitSlop={8} style={{ width: 40, height: 40, alignItems: 'flex-end', justifyContent: 'center' }}>
            <X size={23} color={colors.onPrimary} />
          </Pressable>
        </View>
      }
      contentStyle={{ flex: 1, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24, justifyContent: 'center', gap: 20 }}
    >
      {(impactQuery.isLoading || badgesQuery.isLoading) ? <Loading style={{ minHeight: 160 }} /> : null}
      <Card style={{ minHeight: 360, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24, backgroundColor: colors.primary500, borderColor: colors.primary500 }}>
        <View style={{ width: 104, height: 104, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' }}>
          {badge ? <BadgeIcon name={badge.icon} size={52} color={colors.onPrimary} /> : <Text variant="h1" color={colors.onPrimary}>🌿</Text>}
        </View>
        <Text variant="h2" color={colors.onPrimary} center>{customTitle ?? badge?.title ?? 'Mỗi túi được cứu đều tạo nên khác biệt'}</Text>
        <Text variant="bodyS" color={colors.onPrimary} center>
          {customSubtitle ?? (badge ? 'Huy hiệu mới trong hành trình xanh của tôi' : `${num(impactQuery.data?.impact.kgSaved ?? 0)} kg thực phẩm · ${num(impactQuery.data?.impact.co2 ?? 0)} kg CO₂ giảm`)}
        </Text>
        <View style={{ height: 1, alignSelf: 'stretch', backgroundColor: 'rgba(255,255,255,0.35)' }} />
        <Text variant="caption" color={colors.onPrimary}>FoodSave · Cùng nhau giảm lãng phí</Text>
      </Card>
      <View style={{ gap: 10 }}>
        <Button label="Chia sẻ" icon={Share2} onPress={() => void share()} />
        <Button label="Sao chép nội dung" icon={Copy} variant="secondary" onPress={() => void copy()} />
        <Button label="Lưu ảnh" icon={Download} variant="ghost" onPress={() => Alert.alert('Chưa hỗ trợ lưu ảnh', 'Ứng dụng hiện chưa có tính năng xuất thẻ thành tích thành ảnh. Bạn có thể chụp màn hình hoặc chia sẻ nội dung.')} />
      </View>
    </Screen>
  );
}
