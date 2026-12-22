import { useMemo, useState } from 'react';
import { RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Flame, Trophy } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { ImpactChallenge, ImpactSummary } from '@/api/types';
import { ProgressBar } from '@/components/impact/ProgressBar';
import { Button, Card, Row, Screen, Text, TopAppBar } from '@/components/ui';
import { colors, radius } from '@/theme';

type ChallengeTab = 'active' | 'done';

export default function ImpactChallenges() {
  const [tab, setTab] = useState<ChallengeTab>('active');
  const challengesQuery = useQuery({
    queryKey: ['impact-challenges'],
    queryFn: async () => (await api.get<ImpactChallenge[]>('/impact/challenges')).data,
  });
  const impactQuery = useQuery({
    queryKey: ['buyer-impact'],
    queryFn: async () => (await api.get<ImpactSummary>('/impact')).data,
  });
  const challenges = challengesQuery.data ?? [];
  const completed = useMemo(() => challenges.filter((challenge) => challenge.progress >= challenge.goal), [challenges]);
  const active = useMemo(() => challenges.filter((challenge) => challenge.progress < challenge.goal), [challenges]);
  const visible = tab === 'active' ? active : completed;
  const refresh = () => void Promise.all([challengesQuery.refetch(), impactQuery.refetch()]);

  return (
    <Screen
      scroll
      header={<TopAppBar title="Thử thách" onBack={() => router.back()} />}
      contentStyle={{ paddingTop: 4, paddingBottom: 24, gap: 14 }}
      refreshControl={<RefreshControl refreshing={challengesQuery.isRefetching || impactQuery.isRefetching} onRefresh={refresh} tintColor={colors.primary500} />}
    >
      <Card style={{ gap: 12, backgroundColor: colors.primary500, borderColor: colors.primary500 }}>
        <Row gap={10}>
          <Flame size={25} color={colors.onPrimary} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="h3" color={colors.onPrimary}>Chuỗi {impactQuery.data?.streak ?? 0} ngày liên tiếp</Text>
            <Text variant="caption" color={colors.onPrimary}>Mỗi hành động xanh đều đáng tự hào</Text>
          </View>
        </Row>
        <Row between>
          {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((day, index) => {
            const checked = index >= 7 - Math.min(impactQuery.data?.streak ?? 0, 7);
            return (
              <View key={day} style={{ alignItems: 'center', gap: 5 }}>
                <View style={{ width: 31, height: 31, borderRadius: radius.pill, backgroundColor: checked ? colors.onPrimary : 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' }}>
                  <Text variant="captionMedium" color={checked ? colors.primary700 : colors.onPrimary}>{checked ? '✓' : '·'}</Text>
                </View>
                <Text variant="caption" color={colors.onPrimary}>{day}</Text>
              </View>
            );
          })}
        </Row>
      </Card>

      <Row gap={8}>
        <Button label={`Đang diễn ra (${active.length})`} size="S" full={false} variant={tab === 'active' ? 'primary' : 'secondary'} style={{ flex: 1, paddingHorizontal: 8 }} onPress={() => setTab('active')} />
        <Button label={`Hoàn thành (${completed.length})`} size="S" full={false} variant={tab === 'done' ? 'primary' : 'secondary'} style={{ flex: 1, paddingHorizontal: 8 }} onPress={() => setTab('done')} />
      </Row>

      {(challengesQuery.isError || impactQuery.isError) ? (
        <Card style={{ gap: 8, alignItems: 'center' }}>
          <Text variant="caption" color={colors.error} center>{errorMessage(challengesQuery.error ?? impactQuery.error)}</Text>
          <Button label="Thử lại" size="S" onPress={refresh} />
        </Card>
      ) : null}
      {challengesQuery.isLoading ? (
        <Card style={{ alignItems: 'center', paddingVertical: 28 }}>
          <Text variant="bodyS" color={colors.textSecondary}>Đang tải thử thách…</Text>
        </Card>
      ) : null}
      {challengesQuery.data && visible.length === 0 ? (
        <Card style={{ alignItems: 'center', gap: 6, paddingVertical: 26 }}>
          <Trophy size={30} color={colors.accent500} />
          <Text variant="bodySMedium">{tab === 'active' ? 'Bạn đã hoàn thành mọi thử thách!' : 'Chưa có thử thách hoàn thành'}</Text>
          <Text variant="caption" color={colors.textSecondary} center>Thử thách mới sẽ giúp hành trình xanh thêm thú vị.</Text>
        </Card>
      ) : null}
      {visible.map((challenge) => (
        <Card key={challenge.id} style={{ gap: 10 }}>
          <Row between gap={8}>
            <Text variant="bodySMedium" style={{ flex: 1 }}>{challenge.title}</Text>
            <Text variant="captionMedium" color={colors.accent500}>+{challenge.reward} điểm</Text>
          </Row>
          <ProgressBar value={challenge.progress} goal={challenge.goal} color={tab === 'done' ? colors.accent500 : colors.primary500} />
          <Row between>
            <Text variant="caption" color={colors.textSecondary}>{challenge.progress}/{challenge.goal} hoàn thành</Text>
            <Text variant="caption" color={colors.textSecondary}>{challenge.endsIn}</Text>
          </Row>
        </Card>
      ))}
      <Card style={{ gap: 8, backgroundColor: colors.infoBg, borderColor: colors.infoBg }}>
        <Text variant="caption" color={colors.textSecondary}>API cung cấp tổng chuỗi ngày và tiến độ thử thách, nhưng chưa có check-in theo từng ngày; các dấu ngày là minh họa.</Text>
      </Card>
      <Button label="Xem bảng xếp hạng" icon={Trophy} variant="secondary" onPress={() => router.push('/buyer/impact-leaderboard')} />
    </Screen>
  );
}
