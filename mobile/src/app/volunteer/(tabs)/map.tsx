import { useEffect, useMemo, useState } from 'react';
import { RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { LocateFixed } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { VolunteerTask } from '@/api/types';
import { Button, Card, IconButton, Loading, Row, Screen, Text } from '@/components/ui';
import { VolunteerTaskMap } from '@/components/volunteer-task-map';
import { useLocation } from '@/context/location';
import { colors, radius, shadow } from '@/theme';
import { num } from '@/utils/format';

function openTask(task: VolunteerTask) {
  router.push({
    pathname: task.status === 'ongoing' ? '/volunteer/task-route' : '/volunteer/task-details',
    params: { taskId: task._id },
  });
}

export default function VolunteerMap() {
  const [selectedId, setSelectedId] = useState<string>();
  const { location } = useLocation();
  const availableQuery = useQuery({
    queryKey: ['volunteer-tasks', 'available'],
    queryFn: async () => (await api.get<VolunteerTask[]>('/tasks', { params: { status: 'available' } })).data,
  });
  const ongoingQuery = useQuery({
    queryKey: ['volunteer-tasks', 'ongoing'],
    queryFn: async () => (await api.get<VolunteerTask[]>('/tasks', { params: { status: 'ongoing', mine: 1 } })).data,
  });
  const tasks = useMemo(
    () => [...(availableQuery.data ?? []), ...(ongoingQuery.data ?? [])],
    [availableQuery.data, ongoingQuery.data],
  );
  const selectedTask = tasks.find((task) => task._id === selectedId);
  const refreshing = availableQuery.isRefetching || ongoingQuery.isRefetching;
  const hasError = availableQuery.isError || ongoingQuery.isError;
  const refresh = () => Promise.all([availableQuery.refetch(), ongoingQuery.refetch()]);

  useEffect(() => {
    if (!selectedId && tasks.length) setSelectedId(tasks[0]._id);
  }, [selectedId, tasks]);

  return (
    <Screen
      padded={false}
      scroll
      contentStyle={{ flexGrow: 1, paddingHorizontal: 0, paddingTop: 0, paddingBottom: 0 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={refresh}
          tintColor={colors.primary500}
          colors={[colors.primary500]}
        />
      }
    >
      <View style={{ flex: 1, minHeight: 620 }}>
        <VolunteerTaskMap
          tasks={tasks}
          selectedId={selectedId}
          currentLocation={location}
          onSelect={setSelectedId}
          style={{ flex: 1, borderRadius: 0 }}
        />

        <Row gap={8} style={{ position: 'absolute', top: 12, left: 20 }}>
          <LegendPill label="Điểm lấy đồ" color={colors.primary500} />
          <LegendPill label="Điểm phát" color={colors.accent500} />
        </Row>

        <IconButton
          icon={LocateFixed}
          bg={colors.surface}
          onPress={() => setSelectedId(tasks[0]?._id)}
          style={{
            position: 'absolute',
            right: 20,
            bottom: 282,
            borderRadius: 24,
            ...shadow.card,
          }}
        />

        {availableQuery.isLoading || ongoingQuery.isLoading ? (
          <View style={{ position: 'absolute', top: '38%', left: 0, right: 0 }}>
            <Loading style={{ minHeight: 80 }} />
          </View>
        ) : null}
        {hasError ? (
          <Card style={{ position: 'absolute', top: 76, left: 20, right: 20, alignItems: 'center', gap: 10 }}>
            <Text variant="caption" color={colors.error} center>
              {errorMessage(availableQuery.error ?? ongoingQuery.error)}
            </Text>
            <Button label="Thử lại" size="S" variant="secondary" onPress={refresh} />
          </Card>
        ) : null}
        {!availableQuery.isLoading && !ongoingQuery.isLoading && !hasError && !tasks.length ? (
          <Card style={{ position: 'absolute', top: '38%', left: 20, right: 20, alignItems: 'center', gap: 8 }}>
            <Text variant="h3">Chưa có điểm nhiệm vụ</Text>
            <Text variant="caption" color={colors.textSecondary} center>
              Điểm lấy đồ và điểm phát sẽ xuất hiện khi có nhiệm vụ mới.
            </Text>
          </Card>
        ) : null}

        {selectedTask ? (
          <Card style={{ position: 'absolute', left: 20, right: 20, bottom: 16, gap: 12, padding: 14, ...shadow.card }}>
            <Row between>
              <View style={{ borderRadius: radius.pill, backgroundColor: colors.accent50, paddingHorizontal: 10, paddingVertical: 4 }}>
                <Text variant="captionMedium" color={colors.accent500}>
                  {selectedTask.pickupTime ? `Gấp · trước ${selectedTask.pickupTime}` : 'Nhiệm vụ gần bạn'}
                </Text>
              </View>
              <Text variant="captionMedium" color={colors.primary500}>+{num(selectedTask.hours ?? 1)} giờ TNV</Text>
            </Row>
            <TaskStop color={colors.primary500} label="Lấy tại" name={selectedTask.store?.name ?? 'Cửa hàng'} address={selectedTask.fromAddress || selectedTask.store?.address || 'Chưa có địa chỉ nhận'} />
            <TaskStop color={colors.accent500} label="Giao đến" name={selectedTask.toName ?? 'Điểm phát'} address={selectedTask.toAddress || 'Chưa có địa chỉ giao'} />
            <Row between>
              <Text variant="caption" color={colors.textSecondary}>{selectedTask.meals} suất</Text>
              <Text variant="caption" color={colors.textSecondary}>{num(selectedTask.distanceKm)} km</Text>
              <Text variant="caption" color={colors.textSecondary}>{selectedTask.pickupTime || 'Chưa có giờ nhận'}</Text>
            </Row>
            <Button
              label={selectedTask.status === 'ongoing' ? 'Tiếp tục lộ trình' : 'Nhận nhiệm vụ'}
              size="S"
              onPress={() => openTask(selectedTask)}
            />
          </Card>
        ) : null}
      </View>
    </Screen>
  );
}

function LegendPill({ label, color }: { label: string; color: string }) {
  return (
    <Row gap={6} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: colors.surface, ...shadow.card }}>
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />
      <Text variant="captionMedium">{label}</Text>
    </Row>
  );
}

function TaskStop({ color, label, name, address }: { color: string; label: string; name: string; address: string }) {
  return (
    <Row gap={8} style={{ alignItems: 'flex-start' }}>
      <View style={{ width: 10, height: 10, marginTop: 4, borderRadius: 5, backgroundColor: color }} />
      <View style={{ flex: 1 }}>
        <Text variant="caption" color={colors.textTertiary}>{label}</Text>
        <Text variant="bodySMedium" numberOfLines={1}>{name} · {address}</Text>
      </View>
    </Row>
  );
}
