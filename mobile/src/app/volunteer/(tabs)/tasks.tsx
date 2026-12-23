import { useState } from 'react';
import { Alert, Pressable, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, Clock3, MapPin, PackageCheck } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { VolunteerTask, VolunteerTaskStats } from '@/api/types';
import { Button, Card, IconButton, LinkText, Loading, Row, Screen, Text, Toggle } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { colors, radius } from '@/theme';
import { initials, num } from '@/utils/format';

type TaskAction = 'complete' | 'release';

function TaskCard({
  task,
  pendingAction,
  onOpen,
  onAction,
}: {
  task: VolunteerTask;
  pendingAction?: TaskAction;
  onOpen: () => void;
  onAction: (action: TaskAction) => void;
}) {
  const isAvailable = task.status === 'available';
  return (
    <Card style={{ gap: 12, padding: 14 }}>
      <Row between>
        <Pressable onPress={onOpen} style={{ flex: 1 }} accessibilityRole="button">
          <Text variant="bodySMedium" numberOfLines={1}>{task.title}</Text>
        </Pressable>
        <View
          style={{
            borderRadius: radius.pill,
            backgroundColor: isAvailable ? colors.accent50 : colors.primary50,
            paddingHorizontal: 10,
            paddingVertical: 4,
          }}
        >
          <Text variant="captionMedium" color={isAvailable ? colors.accent500 : colors.primary700}>
            {isAvailable ? `Nhận trước ${task.pickupTime || 'sớm'}` : 'Đang thực hiện'}
          </Text>
        </View>
        <Text variant="captionMedium" color={colors.primary500}>
          +{num(task.hours ?? 1)} giờ TNV
        </Text>
      </Row>

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ width: 12, alignItems: 'center', paddingTop: 4 }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary500 }} />
          <View style={{ width: 1, height: 30, backgroundColor: colors.border }} />
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent500 }} />
        </View>
        <View style={{ flex: 1, gap: 8 }}>
          <Pressable onPress={onOpen}>
            <Text variant="caption" color={colors.textTertiary}>Lấy tại</Text>
            <Text variant="bodySMedium" numberOfLines={1}>
              {task.store?.name ?? 'Cửa hàng'} · {task.fromAddress || task.store?.address || 'Chưa có địa chỉ nhận'}
            </Text>
          </Pressable>
          <Pressable onPress={onOpen}>
            <Text variant="caption" color={colors.textTertiary}>Giao đến</Text>
            <Text variant="bodySMedium" numberOfLines={1}>
              {task.toAddress || task.toName || 'Điểm nhận hỗ trợ'}
            </Text>
          </Pressable>
        </View>
      </View>

      <Row between style={{ flexWrap: 'wrap' }}>
        <Row gap={4}>
          <PackageCheck size={14} color={colors.textSecondary} />
          <Text variant="caption" color={colors.textSecondary}>{task.meals} suất</Text>
        </Row>
        <Row gap={4}>
          <MapPin size={14} color={colors.textSecondary} />
          <Text variant="caption" color={colors.textSecondary}>{num(task.distanceKm)} km</Text>
        </Row>
        <Row gap={4}>
          <Clock3 size={14} color={colors.textSecondary} />
          <Text variant="caption" color={colors.textSecondary}>{task.pickupTime || 'Chưa có giờ nhận'}</Text>
        </Row>
      </Row>

      {isAvailable ? (
        <Button label="Nhận nhiệm vụ" size="S" onPress={onOpen} />
      ) : (
        <View style={{ gap: 8 }}>
          <Button label="Tiếp tục lộ trình" size="S" onPress={onOpen} />
          <Row gap={8}>
            <Button
              label="Hoàn thành"
              size="S"
              variant="secondary"
              loading={pendingAction === 'complete'}
              disabled={!!pendingAction}
              onPress={() => onAction('complete')}
              style={{ flex: 1 }}
            />
            <Button
              label="Nhường nhiệm vụ"
              size="S"
              variant="ghost"
              loading={pendingAction === 'release'}
              disabled={!!pendingAction}
              onPress={() => onAction('release')}
              style={{ flex: 1 }}
            />
          </Row>
        </View>
      )}
    </Card>
  );
}

export default function VolunteerTasks() {
  const { user } = useAuth();
  const [readyForTasks, setReadyForTasks] = useState(true);
  const [pendingActions, setPendingActions] = useState<Record<string, TaskAction>>({});
  const queryClient = useQueryClient();
  const availableQuery = useQuery({
    queryKey: ['volunteer-tasks', 'available'],
    queryFn: async () => (await api.get<VolunteerTask[]>('/tasks', { params: { status: 'available' } })).data,
  });
  const ongoingQuery = useQuery({
    queryKey: ['volunteer-tasks', 'ongoing'],
    queryFn: async () => (await api.get<VolunteerTask[]>('/tasks', { params: { status: 'ongoing', mine: 1 } })).data,
  });
  const statsQuery = useQuery({
    queryKey: ['volunteer-task-stats'],
    queryFn: async () => (await api.get<VolunteerTaskStats>('/tasks/stats')).data,
  });
  const completedQuery = useQuery({
    queryKey: ['volunteer-tasks', 'monthly-hours'],
    queryFn: async () => (await api.get<VolunteerTask[]>('/tasks', { params: { status: 'done', mine: 1 } })).data,
  });

  const mutation = useMutation({
    mutationFn: async ({ taskId, action }: { taskId: string; action: TaskAction }) =>
      (await api.post(`/tasks/${taskId}/${action}`)).data,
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

  const completedThisMonth = (completedQuery.data ?? []).reduce((total, task) => {
    if (!task.completedAt) return total;
    const completedAt = new Date(task.completedAt);
    const now = new Date();
    return completedAt.getFullYear() === now.getFullYear() && completedAt.getMonth() === now.getMonth()
      ? total + (task.hours ?? 1)
      : total;
  }, 0);

  const refresh = () => Promise.all([
    availableQuery.refetch(),
    ongoingQuery.refetch(),
    statsQuery.refetch(),
    completedQuery.refetch(),
  ]);
  const refreshing = availableQuery.isRefetching || ongoingQuery.isRefetching || statsQuery.isRefetching || completedQuery.isRefetching;
  const isLoading = availableQuery.isLoading || ongoingQuery.isLoading || statsQuery.isLoading || completedQuery.isLoading;
  const error = availableQuery.error ?? ongoingQuery.error ?? statsQuery.error ?? completedQuery.error;

  const runAction = (task: VolunteerTask, action: TaskAction) => {
    if (action === 'complete') {
      router.push({ pathname: '/volunteer/task-route', params: { taskId: task._id } });
      return;
    }
    Alert.alert('Nhường nhiệm vụ?', 'Nhiệm vụ sẽ được trả lại danh sách để tình nguyện viên khác nhận.', [
      { text: 'Tiếp tục thực hiện', style: 'cancel' },
      { text: 'Nhường nhiệm vụ', style: 'destructive', onPress: () => mutation.mutate({ taskId: task._id, action }) },
    ]);
  };

  const openTask = (task: VolunteerTask) => {
    router.push({
      pathname: task.status === 'ongoing' ? '/volunteer/task-route' : '/volunteer/task-details',
      params: { taskId: task._id },
    });
  };

  return (
    <Screen
      scroll
      contentStyle={{ paddingTop: 8, paddingBottom: 24, gap: 14 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={refresh}
          tintColor={colors.primary500}
          colors={[colors.primary500]}
        />
      }
    >
      <Row gap={12}>
        <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.accent50, alignItems: 'center', justifyContent: 'center' }}>
          <Text variant="bodyMedium" color={colors.accent500}>{initials(user?.name ?? 'Tình nguyện viên')}</Text>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="caption" color={colors.textSecondary}>Chào {user?.name?.split(' ').slice(-1)[0] ?? 'bạn'},</Text>
          <Text variant="h3">Tối nay bạn giúp được ai?</Text>
        </View>
        <IconButton
          icon={Bell}
          bg={colors.surface}
          badge
          onPress={() => Alert.alert('Thông báo', 'Bạn sẽ nhận thông báo khi có nhiệm vụ mới gần khu vực của mình.')}
          style={{ borderWidth: 1, borderColor: colors.border }}
        />
      </Row>

      <Row gap={12} style={{ padding: 12, borderRadius: radius.lg, backgroundColor: colors.accent500 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="bodySMedium" color={colors.onPrimary}>Sẵn sàng nhận nhiệm vụ</Text>
          <Text variant="caption" color={colors.onPrimary}>
            {readyForTasks
              ? `Bạn sẽ được báo khi có nhiệm vụ gần ${user?.area || 'khu vực của bạn'}`
              : 'Tạm dừng thông báo nhiệm vụ mới'}
          </Text>
        </View>
        <Toggle value={readyForTasks} onChange={setReadyForTasks} />
      </Row>

      <Row between style={{ paddingVertical: 12, borderRadius: radius.lg, backgroundColor: colors.surface }}>
        <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
          <Text variant="h3" color={colors.accent500}>{completedQuery.data ? `${num(completedThisMonth)} giờ` : '—'}</Text>
          <Text variant="caption" color={colors.textSecondary}>TNV tháng này</Text>
        </View>
        <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
          <Text variant="h3" color={colors.accent500}>{statsQuery.data ? num(statsQuery.data.meals) : '—'}</Text>
          <Text variant="caption" color={colors.textSecondary}>suất đã trao</Text>
        </View>
        <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
          <Text variant="h3" color={colors.accent500}>{statsQuery.data ? num(statsQuery.data.tasks) : '—'}</Text>
          <Text variant="caption" color={colors.textSecondary}>nhiệm vụ</Text>
        </View>
      </Row>

      <Row between>
        <Text variant="h3">
          {availableQuery.data ? `Nhiệm vụ gần bạn (${availableQuery.data.length})` : 'Nhiệm vụ gần bạn'}
        </Text>
        <LinkText onPress={() => router.push('/volunteer/map')}>Xem tất cả</LinkText>
      </Row>

      {isLoading ? <Loading style={{ minHeight: 140 }} /> : null}
      {error ? (
        <Card style={{ gap: 12, alignItems: 'center' }}>
          <Text color={colors.error} center>{errorMessage(error)}</Text>
          <Button label="Thử lại" size="S" variant="secondary" onPress={refresh} />
        </Card>
      ) : null}
      {!isLoading && !error && !availableQuery.data?.length && !ongoingQuery.data?.length ? (
        <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 24 }}>
          <Text variant="h3">Chưa có nhiệm vụ mới</Text>
          <Text variant="bodyS" color={colors.textSecondary} center>
            Nhiệm vụ mới sẽ xuất hiện tại đây. Hãy thử làm mới sau.
          </Text>
        </Card>
      ) : null}
      {availableQuery.data?.map((task) => (
        <TaskCard
          key={task._id}
          task={task}
          pendingAction={pendingActions[task._id]}
          onOpen={() => openTask(task)}
          onAction={(action) => runAction(task, action)}
        />
      ))}

      {ongoingQuery.data?.length ? (
        <>
          <Text variant="h3">Đang thực hiện ({ongoingQuery.data.length})</Text>
          {ongoingQuery.data.map((task) => (
            <TaskCard
              key={task._id}
              task={task}
              pendingAction={pendingActions[task._id]}
              onOpen={() => openTask(task)}
              onAction={(action) => runAction(task, action)}
            />
          ))}
        </>
      ) : null}
    </Screen>
  );
}
