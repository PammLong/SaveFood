import { useState } from 'react';
import { Alert, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Clock3, MapPin, PackageCheck } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { VolunteerTask } from '@/api/types';
import { Button, Card, Chip, Loading, Row, Screen, Text } from '@/components/ui';
import { colors, radius } from '@/theme';
import { dateVN, num } from '@/utils/format';

type TaskTab = 'available' | 'ongoing';
type TaskAction = 'accept' | 'complete' | 'release';

function TaskCard({
  task,
  pendingAction,
  onAction,
}: {
  task: VolunteerTask;
  pendingAction?: TaskAction;
  onAction: (action: TaskAction) => void;
}) {
  const isAvailable = task.status === 'available';
  return (
    <Card style={{ gap: 12 }}>
      <Row between>
        <Text variant="bodySMedium" style={{ flex: 1 }}>{task.title}</Text>
        <View
          style={{
            borderRadius: radius.pill,
            backgroundColor: isAvailable ? colors.primary50 : colors.warningBg,
            paddingHorizontal: 10,
            paddingVertical: 5,
          }}
        >
          <Text variant="captionMedium" color={isAvailable ? colors.primary700 : colors.warning}>
            {isAvailable ? 'Có thể nhận' : 'Đang thực hiện'}
          </Text>
        </View>
      </Row>

      <Row gap={8}>
        <PackageCheck size={17} color={colors.primary500} />
        <Text variant="bodyS" color={colors.textSecondary} style={{ flex: 1 }}>
          {task.items || `${task.meals} suất ăn`}
        </Text>
      </Row>

      <View style={{ gap: 8 }}>
        <Row gap={8} style={{ alignItems: 'flex-start' }}>
          <MapPin size={17} color={colors.primary500} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="captionMedium">Nhận tại {task.store?.name ? `· ${task.store.name}` : ''}</Text>
            <Text variant="caption" color={colors.textSecondary}>{task.fromAddress || task.store?.address || 'Chưa có địa chỉ nhận'}</Text>
          </View>
        </Row>
        <Row gap={8} style={{ alignItems: 'flex-start' }}>
          <MapPin size={17} color={colors.accent500} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="captionMedium">Giao đến {task.toName ? `· ${task.toName}` : ''}</Text>
            <Text variant="caption" color={colors.textSecondary}>{task.toAddress || 'Chưa có địa chỉ giao'}</Text>
          </View>
        </Row>
      </View>

      <Row between>
        <Row gap={5}>
          <Clock3 size={15} color={colors.textSecondary} />
          <Text variant="caption" color={colors.textSecondary}>
            {task.pickupTime ? `Nhận lúc ${task.pickupTime}` : 'Chưa có giờ nhận'}
          </Text>
        </Row>
        <Text variant="captionMedium" color={colors.primary700}>
          {task.distanceKm !== undefined ? `${num(task.distanceKm)} km · ` : ''}
          {num(task.hours ?? 1)} giờ
        </Text>
      </Row>

      {isAvailable ? (
        <Button
          label="Nhận nhiệm vụ"
          loading={pendingAction === 'accept'}
          disabled={!!pendingAction}
          onPress={() => onAction('accept')}
        />
      ) : (
        <View style={{ gap: 8 }}>
          <Button
            label="Hoàn thành nhiệm vụ"
            loading={pendingAction === 'complete'}
            disabled={!!pendingAction}
            onPress={() => onAction('complete')}
          />
          <Button
            label="Nhường nhiệm vụ"
            variant="secondary"
            size="S"
            loading={pendingAction === 'release'}
            disabled={!!pendingAction}
            onPress={() => onAction('release')}
          />
        </View>
      )}
    </Card>
  );
}

export default function VolunteerTasks() {
  const [tab, setTab] = useState<TaskTab>('available');
  const [pendingActions, setPendingActions] = useState<Record<string, TaskAction>>({});
  const queryClient = useQueryClient();
  const tasksQuery = useQuery({
    queryKey: ['volunteer-tasks', tab],
    queryFn: async () => {
      const params = tab === 'available' ? { status: 'available' } : { status: 'ongoing', mine: 1 };
      return (await api.get<VolunteerTask[]>('/tasks', { params })).data;
    },
  });

  const taskMutation = useMutation({
    mutationFn: async ({ taskId, action }: { taskId: string; action: TaskAction }) => {
      await api.post(`/tasks/${taskId}/${action}`);
    },
    onMutate: ({ taskId, action }) => setPendingActions((current) => ({ ...current, [taskId]: action })),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['volunteer-tasks'] }),
        queryClient.invalidateQueries({ queryKey: ['volunteer-task-stats'] }),
      ]);
    },
    onError: (error) => Alert.alert('Không thể cập nhật nhiệm vụ', errorMessage(error)),
    onSettled: (_data, _error, { taskId }) => {
      setPendingActions((current) => {
        const next = { ...current };
        delete next[taskId];
        return next;
      });
    },
  });

  const onRefresh = () => tasksQuery.refetch();
  const runAction = (task: VolunteerTask, action: TaskAction) => {
    if (action !== 'release') {
      taskMutation.mutate({ taskId: task._id, action });
      return;
    }
    Alert.alert('Nhường nhiệm vụ?', 'Nhiệm vụ sẽ được trả lại danh sách để tình nguyện viên khác nhận.', [
      { text: 'Tiếp tục thực hiện', style: 'cancel' },
      { text: 'Nhường nhiệm vụ', style: 'destructive', onPress: () => taskMutation.mutate({ taskId: task._id, action }) },
    ]);
  };

  return (
    <Screen
      scroll
      contentStyle={{ paddingTop: 16, paddingBottom: 24, gap: 16 }}
      refreshControl={
        <RefreshControl
          refreshing={tasksQuery.isRefetching}
          onRefresh={onRefresh}
          tintColor={colors.primary500}
          colors={[colors.primary500]}
        />
      }
    >
      <View style={{ gap: 4 }}>
        <Text variant="h1">Nhiệm vụ tình nguyện</Text>
        <Text variant="bodyS" color={colors.textSecondary}>Nhận và trao những phần ăn còn tốt đến đúng nơi cần.</Text>
      </View>

      <View style={{ gap: 8 }}>
        <Row gap={8}>
          <Chip label="Có thể nhận" selected={tab === 'available'} onPress={() => setTab('available')} />
          <Chip label="Đang thực hiện" selected={tab === 'ongoing'} onPress={() => setTab('ongoing')} />
        </Row>
        <Button
          label="Xem nhiệm vụ trên bản đồ"
          variant="ghost"
          size="S"
          full={false}
          style={{ alignSelf: 'flex-end' }}
          onPress={() => router.push('/volunteer/map')}
        />
      </View>

      {tasksQuery.isLoading ? <Loading style={{ minHeight: 180 }} /> : null}
      {tasksQuery.isError ? (
        <Card style={{ gap: 12, alignItems: 'center' }}>
          <Text color={colors.error} center>{errorMessage(tasksQuery.error)}</Text>
          <Button label="Thử lại" size="S" variant="secondary" onPress={onRefresh} />
        </Card>
      ) : null}
      {tasksQuery.data?.length === 0 ? (
        <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 28 }}>
          <Text variant="h3">{tab === 'available' ? 'Chưa có nhiệm vụ mới' : 'Bạn chưa nhận nhiệm vụ nào'}</Text>
          <Text variant="bodyS" color={colors.textSecondary} center>
            {tab === 'available'
              ? 'Nhiệm vụ mới sẽ xuất hiện tại đây. Hãy thử làm mới sau.'
              : 'Các nhiệm vụ bạn nhận sẽ được hiển thị tại đây.'}
          </Text>
        </Card>
      ) : null}
      {tasksQuery.data?.map((task) => (
        <TaskCard
          key={task._id}
          task={task}
          pendingAction={pendingActions[task._id]}
          onAction={(action) => runAction(task, action)}
        />
      ))}
    </Screen>
  );
}
