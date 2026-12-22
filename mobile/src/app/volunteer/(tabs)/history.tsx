import { RefreshControl, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Clock3, MapPin, PackageCheck } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { VolunteerTask, VolunteerTaskStats } from '@/api/types';
import { Button, Card, Loading, Row, Screen, Text } from '@/components/ui';
import { colors, radius } from '@/theme';
import { dateVN, num } from '@/utils/format';

function HistoryTaskCard({ task }: { task: VolunteerTask }) {
  const completed = task.status === 'done';
  return (
    <Card style={{ gap: 12 }}>
      <Row between>
        <Text variant="bodySMedium" style={{ flex: 1 }}>{task.title}</Text>
        <View
          style={{
            borderRadius: radius.pill,
            backgroundColor: completed ? colors.primary50 : colors.warningBg,
            paddingHorizontal: 10,
            paddingVertical: 5,
          }}
        >
          <Text variant="captionMedium" color={completed ? colors.primary700 : colors.warning}>
            {completed ? 'Đã hoàn thành' : 'Đang thực hiện'}
          </Text>
        </View>
      </Row>
      <Row gap={8}>
        <PackageCheck size={17} color={colors.primary500} />
        <Text variant="bodyS" color={colors.textSecondary} style={{ flex: 1 }}>
          {task.items || `${task.meals} suất ăn`}
        </Text>
      </Row>
      <View style={{ gap: 6 }}>
        <Row gap={8}>
          <MapPin size={16} color={colors.primary500} />
          <Text variant="caption" color={colors.textSecondary} style={{ flex: 1 }} numberOfLines={2}>
            {task.fromAddress || task.store?.address || 'Chưa có địa chỉ nhận'}
          </Text>
        </Row>
        <Row gap={8}>
          <MapPin size={16} color={colors.accent500} />
          <Text variant="caption" color={colors.textSecondary} style={{ flex: 1 }} numberOfLines={2}>
            {task.toAddress || task.toName || 'Chưa có địa chỉ giao'}
          </Text>
        </Row>
      </View>
      <Row between>
        <Row gap={5}>
          <Clock3 size={15} color={colors.textSecondary} />
          <Text variant="caption" color={colors.textSecondary}>
            {completed ? `Hoàn thành ${dateVN(task.completedAt)}` : `Đã nhận ${dateVN(task.createdAt)}`}
          </Text>
        </Row>
        <Text variant="captionMedium" color={colors.primary700}>{num(task.hours ?? 1)} giờ</Text>
      </Row>
    </Card>
  );
}

export default function VolunteerHistory() {
  const tasksQuery = useQuery({
    queryKey: ['volunteer-tasks', 'history'],
    queryFn: async () =>
      (await api.get<VolunteerTask[]>('/tasks', { params: { status: 'ongoing,done', mine: 1 } })).data,
  });
  const statsQuery = useQuery({
    queryKey: ['volunteer-task-stats'],
    queryFn: async () => (await api.get<VolunteerTaskStats>('/tasks/stats')).data,
  });
  const refreshing = tasksQuery.isRefetching || statsQuery.isRefetching;
  const refresh = () => Promise.all([tasksQuery.refetch(), statsQuery.refetch()]);
  const hasError = tasksQuery.isError || statsQuery.isError;

  return (
    <Screen
      scroll
      contentStyle={{ paddingTop: 16, paddingBottom: 24, gap: 16 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={refresh}
          tintColor={colors.primary500}
          colors={[colors.primary500]}
        />
      }
    >
      <View style={{ gap: 4 }}>
        <Text variant="h1">Lịch sử tình nguyện</Text>
        <Text variant="bodyS" color={colors.textSecondary}>Theo dõi những chuyến đi bạn đã nhận và hoàn thành.</Text>
      </View>

      {statsQuery.data ? (
        <Card style={{ gap: 14 }}>
          <Row between>
            <View style={{ flex: 1, alignItems: 'center', gap: 3 }}>
              <Text variant="h3" color={colors.primary700}>{statsQuery.data.tasks}</Text>
              <Text variant="caption" color={colors.textSecondary}>chuyến hoàn tất</Text>
            </View>
            <View style={{ width: 1, height: 38, backgroundColor: colors.border }} />
            <View style={{ flex: 1, alignItems: 'center', gap: 3 }}>
              <Text variant="h3" color={colors.primary700}>{num(statsQuery.data.hours)}</Text>
              <Text variant="caption" color={colors.textSecondary}>giờ tình nguyện</Text>
            </View>
          </Row>
          <View style={{ height: 1, backgroundColor: colors.border }} />
          <Row between>
            <Text variant="caption" color={colors.textSecondary}>Suất ăn đã trao</Text>
            <Text variant="captionMedium">{statsQuery.data.meals}</Text>
          </Row>
          <Row between>
            <Text variant="caption" color={colors.textSecondary}>Quãng đường</Text>
            <Text variant="captionMedium">{num(statsQuery.data.km)} km</Text>
          </Row>
        </Card>
      ) : null}

      {tasksQuery.isLoading || statsQuery.isLoading ? <Loading style={{ minHeight: 160 }} /> : null}
      {hasError ? (
        <Card style={{ gap: 12, alignItems: 'center' }}>
          <Text color={colors.error} center>
            {errorMessage(tasksQuery.error ?? statsQuery.error)}
          </Text>
          <Button label="Thử lại" size="S" variant="secondary" onPress={refresh} />
        </Card>
      ) : null}
      {tasksQuery.data?.length === 0 ? (
        <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 28 }}>
          <Text variant="h3">Chưa có nhiệm vụ trong lịch sử</Text>
          <Text variant="bodyS" color={colors.textSecondary} center>
            Nhiệm vụ bạn đã nhận hoặc hoàn thành sẽ xuất hiện tại đây.
          </Text>
        </Card>
      ) : null}
      {tasksQuery.data?.map((task) => <HistoryTaskCard key={task._id} task={task} />)}
    </Screen>
  );
}
