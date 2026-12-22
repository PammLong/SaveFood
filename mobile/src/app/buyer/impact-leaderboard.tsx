import { useState } from 'react';
import { RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Crown, MapPin, Users } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { LeaderboardEntry } from '@/api/types';
import { Button, Card, Chip, Loading, Row, Screen, Text, TopAppBar } from '@/components/ui';
import { colors, radius } from '@/theme';

type Period = 'week' | 'month' | 'all';
type Scope = 'area' | 'friends';

function initials(name: string) {
  return name.trim().split(/\s+/).slice(-2).map((part) => part[0] ?? '').join('').toLocaleUpperCase('vi');
}

export default function ImpactLeaderboard() {
  const [period, setPeriod] = useState<Period>('all');
  const [scope, setScope] = useState<Scope>('area');
  const leaderboardQuery = useQuery({
    queryKey: ['impact-leaderboard'],
    queryFn: async () => (await api.get<LeaderboardEntry[]>('/impact/leaderboard')).data,
  });
  const entries = leaderboardQuery.data ?? [];
  const top = entries.slice(0, 3);
  const podium = [top[1], top[0], top[2]].filter(Boolean);
  const currentUser = entries.find((entry) => entry.me);
  const refresh = () => void leaderboardQuery.refetch();

  return (
    <Screen
      scroll
      header={<TopAppBar title="Bảng xếp hạng" onBack={() => router.back()} />}
      contentStyle={{ paddingTop: 4, paddingBottom: 24, gap: 14 }}
      refreshControl={<RefreshControl refreshing={leaderboardQuery.isRefetching} onRefresh={refresh} tintColor={colors.primary500} />}
    >
      <Row gap={8}>
        <Chip label="Toàn khu vực" icon={MapPin} selected={scope === 'area'} onPress={() => setScope('area')} style={{ flex: 1, justifyContent: 'center' }} />
        <Chip label="Bạn bè" icon={Users} selected={scope === 'friends'} onPress={() => setScope('friends')} style={{ flex: 1, justifyContent: 'center' }} />
      </Row>
      <Row gap={8}>
        <Button label="Tuần" size="S" full={false} variant={period === 'week' ? 'primary' : 'secondary'} style={{ flex: 1 }} onPress={() => setPeriod('week')} />
        <Button label="Tháng" size="S" full={false} variant={period === 'month' ? 'primary' : 'secondary'} style={{ flex: 1 }} onPress={() => setPeriod('month')} />
        <Button label="Tất cả" size="S" full={false} variant={period === 'all' ? 'primary' : 'secondary'} style={{ flex: 1 }} onPress={() => setPeriod('all')} />
      </Row>

      {leaderboardQuery.isLoading ? <Loading style={{ minHeight: 160 }} /> : null}
      {leaderboardQuery.isError ? (
        <Card style={{ gap: 8, alignItems: 'center' }}>
          <Text variant="caption" color={colors.error} center>{errorMessage(leaderboardQuery.error)}</Text>
          <Button label="Thử lại" size="S" onPress={refresh} />
        </Card>
      ) : null}
      {leaderboardQuery.data && entries.length === 0 ? (
        <Card style={{ alignItems: 'center', paddingVertical: 24 }}>
          <Text variant="bodyS" color={colors.textSecondary}>Chưa có dữ liệu xếp hạng.</Text>
        </Card>
      ) : null}

      {entries.length > 0 ? (
        <Card style={{ minHeight: 230, paddingHorizontal: 12, paddingTop: 18, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 8 }}>
          {podium.map((entry) => {
            const winner = entry.rank === 1;
            const height = winner ? 136 : entry.rank === 2 ? 110 : 92;
            return (
              <View key={entry._id} style={{ width: '30%', height, alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
                <View style={{ width: winner ? 62 : 52, height: winner ? 62 : 52, borderRadius: radius.pill, backgroundColor: winner ? colors.accent50 : colors.primary50, borderWidth: winner ? 2 : 1, borderColor: winner ? colors.accent500 : colors.primary500, alignItems: 'center', justifyContent: 'center' }}>
                  {winner ? <Crown size={20} color={colors.accent500} /> : <Text variant="bodySMedium" color={colors.primary700}>{initials(entry.name)}</Text>}
                </View>
                <Text variant="captionMedium" numberOfLines={1} center>{entry.name}</Text>
                <Text variant="caption" color={colors.textSecondary}>{entry.kg.toLocaleString('vi-VN')} kg</Text>
                <View style={{ width: '100%', height: winner ? 35 : 25, borderTopLeftRadius: radius.sm, borderTopRightRadius: radius.sm, backgroundColor: winner ? colors.accent500 : colors.primary50, alignItems: 'center', justifyContent: 'center' }}>
                  <Text variant="bodySMedium" color={winner ? colors.onPrimary : colors.primary700}>#{entry.rank}</Text>
                </View>
              </View>
            );
          })}
        </Card>
      ) : null}

      {entries.filter((entry) => entry.rank > 3).map((entry) => (
        <Card key={entry._id} style={{ paddingVertical: 12 }}>
          <Row gap={10}>
            <Text variant="bodySMedium" color={colors.textSecondary} style={{ width: 30 }}>#{entry.rank}</Text>
            <View style={{ width: 38, height: 38, borderRadius: radius.pill, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center' }}>
              <Text variant="captionMedium" color={colors.primary700}>{initials(entry.name)}</Text>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="bodySMedium">{entry.name}{entry.me ? ' (Bạn)' : ''}</Text>
              <Text variant="caption" color={colors.textSecondary}>{entry.kg.toLocaleString('vi-VN')} kg thực phẩm được cứu</Text>
            </View>
            <Text variant="captionMedium" color={colors.primary700}>{entry.points.toLocaleString('vi-VN')} đ</Text>
          </Row>
        </Card>
      ))}

      {currentUser ? (
        <Card style={{ borderColor: colors.primary500, borderWidth: 1.5, backgroundColor: colors.primary50 }}>
          <Row gap={10}>
            <Text variant="bodySMedium" color={colors.primary700} style={{ width: 30 }}>#{currentUser.rank}</Text>
            <View style={{ flex: 1 }}>
              <Text variant="bodySMedium">Vị trí của bạn</Text>
              <Text variant="caption" color={colors.textSecondary}>{currentUser.kg.toLocaleString('vi-VN')} kg · {currentUser.points.toLocaleString('vi-VN')} điểm</Text>
            </View>
          </Row>
        </Card>
      ) : null}
      <Card style={{ backgroundColor: colors.infoBg, borderColor: colors.infoBg }}>
        <Text variant="caption" color={colors.textSecondary}>
          Bộ lọc khu vực, bạn bè và thời gian hiện chỉ là giao diện. API trả top 50 toàn hệ thống, xếp hạng tích lũy mọi thời điểm.
        </Text>
      </Card>
    </Screen>
  );
}
