import { useState } from 'react';
import { Platform, RefreshControl, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { MapPin } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { LatLng, VolunteerTask } from '@/api/types';
import { Button, Card, Loading, Row, Screen, Text } from '@/components/ui';
import { colors, radius } from '@/theme';
import { num } from '@/utils/format';

const DEFAULT_CENTER = { lat: 16.0678, lng: 108.2208 };

function hasLocation(location?: LatLng): location is LatLng {
  return !!location && Number.isFinite(location.lat) && Number.isFinite(location.lng);
}

function TaskLocationCard({ task, onPress }: { task: VolunteerTask; onPress?: () => void }) {
  return (
    <Card onPress={onPress} style={{ gap: 10 }}>
      <Text variant="bodySMedium">{task.title}</Text>
      <Row gap={8} style={{ alignItems: 'flex-start' }}>
        <MapPin size={17} color={colors.primary500} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="captionMedium">Điểm nhận · {task.store?.name ?? 'Cửa hàng'}</Text>
          <Text variant="caption" color={colors.textSecondary}>{task.fromAddress || task.store?.address || 'Chưa có địa chỉ nhận'}</Text>
        </View>
      </Row>
      <Row gap={8} style={{ alignItems: 'flex-start' }}>
        <MapPin size={17} color={colors.accent500} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="captionMedium">Điểm giao · {task.toName ?? 'Điểm nhận hỗ trợ'}</Text>
          <Text variant="caption" color={colors.textSecondary}>{task.toAddress ?? 'Chưa có địa chỉ giao'}</Text>
        </View>
      </Row>
      <Row between>
        <Text variant="caption" color={colors.textSecondary}>{task.pickupTime ? `Nhận lúc ${task.pickupTime}` : 'Chưa có giờ nhận'}</Text>
        <Text variant="captionMedium" color={colors.primary700}>{num(task.distanceKm)} km</Text>
      </Row>
    </Card>
  );
}

function NativeTaskMap({
  tasks,
  selectedId,
  onSelect,
}: {
  tasks: VolunteerTask[];
  selectedId?: string;
  onSelect: (id: string) => void;
}) {
  if (Platform.OS === 'web') return null;
  const maps = require('react-native-maps') as typeof import('react-native-maps');
  const MapView = maps.default;
  const Marker = maps.Marker;
  const Polyline = maps.Polyline;
  const firstTask = tasks.find((task) => hasLocation(task.fromLocation) || hasLocation(task.toLocation));
  const center = hasLocation(firstTask?.fromLocation)
    ? firstTask.fromLocation
    : hasLocation(firstTask?.toLocation)
      ? firstTask.toLocation
      : DEFAULT_CENTER;
  const selectedTask = tasks.find((task) => task._id === selectedId);

  return (
    <MapView
      style={{ height: 340, borderRadius: radius.lg, overflow: 'hidden' }}
      initialRegion={{ latitude: center.lat, longitude: center.lng, latitudeDelta: 0.045, longitudeDelta: 0.045 }}
    >
      {tasks.flatMap((task) => {
        const markers = [];
        if (hasLocation(task.fromLocation)) {
          markers.push(
            <Marker
              key={`${task._id}-pickup`}
              coordinate={{ latitude: task.fromLocation.lat, longitude: task.fromLocation.lng }}
              title={`Điểm nhận · ${task.store?.name ?? task.title}`}
              description={task.fromAddress ?? task.store?.address}
              pinColor={colors.primary500}
              onPress={() => onSelect(task._id)}
            />,
          );
        }
        if (hasLocation(task.toLocation)) {
          markers.push(
            <Marker
              key={`${task._id}-dropoff`}
              coordinate={{ latitude: task.toLocation.lat, longitude: task.toLocation.lng }}
              title={`Điểm giao · ${task.toName ?? task.title}`}
              description={task.toAddress}
              pinColor={colors.accent500}
              onPress={() => onSelect(task._id)}
            />,
          );
        }
        return markers;
      })}
      {selectedTask && hasLocation(selectedTask.fromLocation) && hasLocation(selectedTask.toLocation) ? (
        <Polyline
          coordinates={[
            { latitude: selectedTask.fromLocation.lat, longitude: selectedTask.fromLocation.lng },
            { latitude: selectedTask.toLocation.lat, longitude: selectedTask.toLocation.lng },
          ]}
          strokeColor={colors.primary500}
          strokeWidth={3}
        />
      ) : null}
    </MapView>
  );
}

export default function VolunteerMap() {
  const [selectedId, setSelectedId] = useState<string>();
  const availableQuery = useQuery({
    queryKey: ['volunteer-tasks', 'available'],
    queryFn: async () => (await api.get<VolunteerTask[]>('/tasks', { params: { status: 'available' } })).data,
  });
  const ongoingQuery = useQuery({
    queryKey: ['volunteer-tasks', 'ongoing'],
    queryFn: async () => (await api.get<VolunteerTask[]>('/tasks', { params: { status: 'ongoing', mine: 1 } })).data,
  });
  const tasks = [...(availableQuery.data ?? []), ...(ongoingQuery.data ?? [])];
  const selectedTask = tasks.find((task) => task._id === selectedId);
  const refreshing = availableQuery.isRefetching || ongoingQuery.isRefetching;
  const refresh = () => Promise.all([availableQuery.refetch(), ongoingQuery.refetch()]);
  const hasError = availableQuery.isError || ongoingQuery.isError;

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
        <Text variant="h1">Bản đồ nhiệm vụ</Text>
        <Text variant="bodyS" color={colors.textSecondary}>Xanh: điểm nhận · Cam: điểm giao</Text>
      </View>

      {availableQuery.isLoading || ongoingQuery.isLoading ? <Loading style={{ minHeight: 180 }} /> : null}
      {hasError ? (
        <Card style={{ gap: 12, alignItems: 'center' }}>
          <Text color={colors.error} center>
            {errorMessage(availableQuery.error ?? ongoingQuery.error)}
          </Text>
          <Button label="Thử lại" size="S" variant="secondary" onPress={refresh} />
        </Card>
      ) : null}

      {!availableQuery.isLoading && !ongoingQuery.isLoading && !hasError && tasks.length === 0 ? (
        <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 28 }}>
          <Text variant="h3">Chưa có điểm nhiệm vụ</Text>
          <Text variant="bodyS" color={colors.textSecondary} center>Điểm nhận và giao sẽ xuất hiện khi có nhiệm vụ mới.</Text>
        </Card>
      ) : null}

      {tasks.length > 0 ? (
        Platform.OS === 'web' ? (
          <View style={{ gap: 10 }}>
            <Text variant="h3">Danh sách điểm nhận và giao</Text>
            {tasks.map((task) => (
              <TaskLocationCard key={task._id} task={task} onPress={() => setSelectedId(task._id)} />
            ))}
          </View>
        ) : (
          <>
            <NativeTaskMap tasks={tasks} selectedId={selectedId} onSelect={setSelectedId} />
            {selectedTask ? (
              <TaskLocationCard task={selectedTask} />
            ) : (
              <Card style={{ gap: 6 }}>
                <Text variant="bodySMedium">Chọn một điểm trên bản đồ</Text>
                <Text variant="caption" color={colors.textSecondary}>Nhấn vào điểm nhận hoặc điểm giao để xem chi tiết nhiệm vụ.</Text>
              </Card>
            )}
          </>
        )
      ) : null}
    </Screen>
  );
}
