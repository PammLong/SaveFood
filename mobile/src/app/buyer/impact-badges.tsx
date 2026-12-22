import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { api, errorMessage } from '@/api/client';
import type { ImpactBadge } from '@/api/types';
import { BadgeIcon } from '@/components/impact/BadgeIcon';
import { ProgressBar } from '@/components/impact/ProgressBar';
import { Button, Card, Loading, Row, Screen, Text, TopAppBar } from '@/components/ui';
import { EXTRA_BADGES } from '@/utils/impact';
import { colors, radius } from '@/theme';

type BadgeFilter = 'all' | 'unlocked' | 'locked';

export default function ImpactBadges() {
  const [filter, setFilter] = useState<BadgeFilter>('all');
  const badgesQuery = useQuery({
    queryKey: ['impact-badges'],
    queryFn: async () => (await api.get<ImpactBadge[]>('/impact/badges')).data,
  });
  const catalog = useMemo(() => [...(badgesQuery.data ?? []), ...EXTRA_BADGES], [badgesQuery.data]);
  const visibleBadges = catalog.filter((badge) => {
    if (filter === 'unlocked') return badge.unlocked;
    if (filter === 'locked') return !badge.unlocked;
    return true;
  });
  const earnedCount = (badgesQuery.data ?? []).filter((badge) => badge.unlocked).length;
  const refresh = () => void badgesQuery.refetch();

  return (
    <Screen
      scroll
      header={<TopAppBar title="Huy hiệu" onBack={() => router.back()} />}
      contentStyle={{ paddingTop: 4, paddingBottom: 24, gap: 14 }}
      refreshControl={<RefreshControl refreshing={badgesQuery.isRefetching} onRefresh={refresh} tintColor={colors.primary500} />}
    >
      <Card style={{ gap: 8 }}>
        <Row gap={8}>
          <Text variant="h3" color={colors.primary700}>{earnedCount}</Text>
          <Text variant="bodyS" color={colors.textSecondary}>/ 20 huy hiệu đã mở khóa</Text>
        </Row>
        <ProgressBar value={earnedCount} goal={20} />
      </Card>

      <Row gap={8}>
        <Button label="Tất cả" size="S" full={false} variant={filter === 'all' ? 'primary' : 'secondary'} style={{ flex: 1, paddingHorizontal: 8 }} onPress={() => setFilter('all')} />
        <Button label="Đã đạt" size="S" full={false} variant={filter === 'unlocked' ? 'primary' : 'secondary'} style={{ flex: 1, paddingHorizontal: 8 }} onPress={() => setFilter('unlocked')} />
        <Button label="Chưa đạt" size="S" full={false} variant={filter === 'locked' ? 'primary' : 'secondary'} style={{ flex: 1, paddingHorizontal: 8 }} onPress={() => setFilter('locked')} />
      </Row>

      {badgesQuery.isLoading ? <Loading style={{ minHeight: 160 }} /> : null}
      {badgesQuery.isError ? (
        <Card style={{ gap: 10, alignItems: 'center' }}>
          <Text variant="bodyS" color={colors.error} center>{errorMessage(badgesQuery.error)}</Text>
          <Button label="Thử lại" size="S" onPress={refresh} />
        </Card>
      ) : null}
      {badgesQuery.data && visibleBadges.length === 0 ? (
        <Card style={{ alignItems: 'center', gap: 6, paddingVertical: 24 }}>
          <Text variant="bodySMedium">{filter === 'unlocked' ? 'Chưa có huy hiệu đạt được' : 'Không còn huy hiệu cần chinh phục'}</Text>
          <Text variant="caption" color={colors.textSecondary} center>Tiếp tục giải cứu thực phẩm để mở thêm huy hiệu.</Text>
        </Card>
      ) : null}

      {badgesQuery.data ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 16 }}>
          {visibleBadges.map((badge) => {
            const locked = !badge.unlocked;
            return (
              <Pressable
                key={badge.id}
                accessibilityRole="button"
                onPress={() => router.push({ pathname: '/buyer/impact-badge-detail', params: { badgeId: badge.id } })}
                style={{ width: '31%', minHeight: 134, alignItems: 'center', gap: 6, paddingHorizontal: 3 }}
              >
                <View style={{ width: 68, height: 68, borderRadius: radius.pill, backgroundColor: locked ? colors.bg : colors.primary50, borderWidth: 2, borderColor: locked ? colors.border : colors.primary500, alignItems: 'center', justifyContent: 'center' }}>
                  <BadgeIcon name={badge.icon} locked={locked} size={25} />
                </View>
                <Text variant="captionMedium" center numberOfLines={2}>{badge.title}</Text>
                <Text variant="caption" color={locked ? colors.textTertiary : colors.textSecondary} center numberOfLines={2}>
                  {locked ? `${badge.progress}/${badge.goal} · ${badge.desc}` : badge.desc}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <Card style={{ backgroundColor: colors.infoBg, borderColor: colors.infoBg }}>
        <Text variant="caption" color={colors.textSecondary}>
          8 huy hiệu có tiến độ từ máy chủ; 12 huy hiệu còn lại là mẫu giao diện và chưa có tiến độ lưu trữ.
        </Text>
      </Card>
    </Screen>
  );
}
