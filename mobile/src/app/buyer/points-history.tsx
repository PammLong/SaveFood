import { useMemo, useState } from 'react';
import { RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowDownLeft, ArrowUpRight, Gift } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { PointHistory } from '@/api/types';
import { Button, Card, Row, Screen, Text, TopAppBar } from '@/components/ui';
import { colors, radius } from '@/theme';

type HistoryFilter = 'all' | 'earn' | 'spend';

function dateLabel(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('vi-VN', { day: 'numeric', month: 'long', year: 'numeric' });
}

export default function PointsHistory() {
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const historyQuery = useQuery({
    queryKey: ['points-history'],
    queryFn: async () => (await api.get<PointHistory>('/users/me/points')).data,
  });
  const transactions = useMemo(
    () => (historyQuery.data?.history ?? []).filter((item) => filter === 'all' || item.type === filter),
    [filter, historyQuery.data],
  );
  const refresh = () => void historyQuery.refetch();

  return (
    <Screen
      scroll
      header={<TopAppBar title="Lịch sử điểm thưởng" onBack={() => router.back()} />}
      contentStyle={{ paddingTop: 4, paddingBottom: 24, gap: 14 }}
      refreshControl={<RefreshControl refreshing={historyQuery.isRefetching} onRefresh={refresh} tintColor={colors.primary500} />}
    >
      <Card style={{ gap: 10, backgroundColor: colors.accent500, borderColor: colors.accent500 }}>
        <Text variant="bodyS" color={colors.onPrimary}>Số dư điểm của bạn</Text>
        <Row between>
          <Text variant="h1" color={colors.onPrimary}>{(historyQuery.data?.points ?? 0).toLocaleString('vi-VN')}</Text>
          <Button label="Đổi quà" size="S" full={false} variant="secondary" icon={Gift} style={{ borderColor: colors.onPrimary }} onPress={() => router.push('/buyer/impact-rewards')} />
        </Row>
      </Card>
      <Row gap={8}>
        <Button label="Tất cả" size="S" full={false} variant={filter === 'all' ? 'primary' : 'secondary'} style={{ flex: 1 }} onPress={() => setFilter('all')} />
        <Button label="Đã nhận" size="S" full={false} variant={filter === 'earn' ? 'primary' : 'secondary'} style={{ flex: 1 }} onPress={() => setFilter('earn')} />
        <Button label="Đã dùng" size="S" full={false} variant={filter === 'spend' ? 'primary' : 'secondary'} style={{ flex: 1 }} onPress={() => setFilter('spend')} />
      </Row>
      {historyQuery.isLoading ? (
        <Card style={{ alignItems: 'center', paddingVertical: 28 }}>
          <Text variant="bodyS" color={colors.textSecondary}>Đang tải lịch sử điểm…</Text>
        </Card>
      ) : null}
      {historyQuery.isError ? (
        <Card style={{ gap: 8, alignItems: 'center' }}>
          <Text variant="caption" color={colors.error} center>{errorMessage(historyQuery.error)}</Text>
          <Button label="Thử lại" size="S" onPress={refresh} />
        </Card>
      ) : null}
      {historyQuery.data && transactions.length === 0 ? (
        <Card style={{ alignItems: 'center', gap: 6, paddingVertical: 24 }}>
          <Text variant="bodySMedium">Chưa có giao dịch điểm</Text>
          <Text variant="caption" color={colors.textSecondary} center>Điểm sẽ được ghi nhận tại đây khi bạn tích lũy hoặc đổi quà.</Text>
        </Card>
      ) : null}
      {transactions.map((transaction) => {
        const earned = transaction.type === 'earn';
        return (
          <Card key={transaction._id} style={{ paddingVertical: 12 }}>
            <Row gap={10}>
              <View style={{ width: 40, height: 40, borderRadius: radius.pill, backgroundColor: earned ? colors.primary50 : colors.accent50, alignItems: 'center', justifyContent: 'center' }}>
                {earned ? <ArrowDownLeft size={20} color={colors.primary500} /> : <ArrowUpRight size={20} color={colors.accent500} />}
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <Text variant="bodySMedium">{transaction.reason}</Text>
                <Text variant="caption" color={colors.textSecondary}>{dateLabel(transaction.createdAt)}</Text>
              </View>
              <Text variant="bodySMedium" color={earned ? colors.primary700 : colors.accent500}>
                {earned ? '+' : '−'}{transaction.amount.toLocaleString('vi-VN')}
              </Text>
            </Row>
          </Card>
        );
      })}
    </Screen>
  );
}
