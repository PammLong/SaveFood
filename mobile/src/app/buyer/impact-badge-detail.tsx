import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Share2, Star, X } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { ImpactBadge, ImpactSummary } from '@/api/types';
import { BadgeIcon } from '@/components/impact/BadgeIcon';
import { ProgressBar } from '@/components/impact/ProgressBar';
import { Button, Card, Loading, Screen, Text } from '@/components/ui';
import { currentBadgeMetric, EXTRA_BADGES, nextBadgeGoal } from '@/utils/impact';
import { colors, radius } from '@/theme';
import { num } from '@/utils/format';

export default function ImpactBadgeDetail() {
  const { badgeId } = useLocalSearchParams<{ badgeId?: string }>();
  const id = typeof badgeId === 'string' ? badgeId : '';
  const badgesQuery = useQuery({
    queryKey: ['impact-badges'],
    queryFn: async () => (await api.get<ImpactBadge[]>('/impact/badges')).data,
  });
  const impactQuery = useQuery({
    queryKey: ['buyer-impact'],
    queryFn: async () => (await api.get<ImpactSummary>('/impact')).data,
  });
  const badge = useMemo(
    () => badgesQuery.data?.find((item) => item.id === id) ?? EXTRA_BADGES.find((item) => item.id === id),
    [badgesQuery.data, id],
  );
  const metricValue = badge ? currentBadgeMetric(badge, impactQuery.data) : 0;
  const nextGoal = badge ? nextBadgeGoal(badge) : 1;
  const rarity = badge?.unlocked ? 18 : 42;

  return (
    <Screen
      padded={false}
      contentStyle={{ flex: 1, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16, alignItems: 'center', gap: 14 }}
      header={
        <View style={{ height: 40, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'flex-end' }}>
          <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Đóng" hitSlop={8} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
            <X size={24} color={colors.text} />
          </Pressable>
        </View>
      }
    >
      {badgesQuery.isLoading ? <Loading style={{ minHeight: 220 }} /> : null}
      {(badgesQuery.isError || impactQuery.isError) ? (
        <Card style={{ gap: 8 }}>
          <Text variant="caption" color={colors.error}>{errorMessage(badgesQuery.error ?? impactQuery.error)}</Text>
          <Button label="Thử lại" size="S" onPress={() => void Promise.all([badgesQuery.refetch(), impactQuery.refetch()])} />
        </Card>
      ) : null}
      {badge ? (
        <>
          <View style={{ width: 210, height: 210, borderRadius: radius.pill, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: 164, height: 164, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 4, borderColor: colors.primary500, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: 124, height: 124, borderRadius: radius.pill, backgroundColor: colors.primary500, alignItems: 'center', justifyContent: 'center' }}>
                <BadgeIcon name={badge.icon} locked={!badge.unlocked} size={58} color={colors.onPrimary} />
              </View>
            </View>
          </View>
          <Text variant="h1" center>{badge.title}</Text>
          <Text variant="bodySMedium" color={badge.unlocked ? colors.primary500 : colors.textSecondary} center>
            {badge.unlocked ? 'Đã mở khóa' : `${badge.progress}/${badge.goal} · đang chinh phục`}
          </Text>
          <Text variant="bodyS" color={colors.textSecondary} center>{badge.desc}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: colors.accent50 }}>
            <Star size={16} color={colors.accent500} />
            <Text variant="captionMedium">Tỷ lệ hiếm (demo): {rarity}%</Text>
          </View>
          <Card style={{ alignSelf: 'stretch', gap: 8, backgroundColor: colors.bg }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <Text variant="bodySMedium" style={{ flex: 1 }}>Tiếp theo: mốc {nextGoal}</Text>
              <Text variant="captionMedium" color={colors.primary500}>{num(metricValue)}/{nextGoal}</Text>
            </View>
            <ProgressBar value={metricValue} goal={nextGoal} />
          </Card>
          {'localOnly' in badge && badge.localOnly ? (
            <Text variant="caption" color={colors.textTertiary} center>Huy hiệu mẫu; tiến độ chưa được lưu trên máy chủ.</Text>
          ) : (
            <Text variant="caption" color={colors.textTertiary} center>Tỷ lệ hiếm và mốc sau là thông tin demo; API chưa cung cấp dữ liệu này.</Text>
          )}
          <View style={{ flex: 1 }} />
          <Button label="Chia sẻ thành tích" icon={Share2} onPress={() => router.push({ pathname: '/buyer/impact-share', params: { badgeId: badge.id } })} />
          <Button label="Xem tất cả huy hiệu" variant="secondary" onPress={() => router.replace('/buyer/impact-badges')} />
        </>
      ) : badgesQuery.data ? (
        <Card style={{ gap: 10, alignItems: 'center' }}>
          <Text variant="h3" center>Không tìm thấy huy hiệu</Text>
          <Button label="Xem tất cả huy hiệu" size="S" onPress={() => router.replace('/buyer/impact-badges')} />
        </Card>
      ) : null}
    </Screen>
  );
}
