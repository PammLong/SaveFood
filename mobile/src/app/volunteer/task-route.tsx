import { useState } from 'react';
import { Alert, Linking, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { PackageCheck, Phone } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { VolunteerTask } from '@/api/types';
import { Button, Card, IconButton, Loading, Row, Screen, Text } from '@/components/ui';
import { VolunteerTaskMap } from '@/components/volunteer-task-map';
import { useLocation } from '@/context/location';
import { colors, radius, shadow } from '@/theme';
import { num } from '@/utils/format';

type RouteStep = 'pickup' | 'delivery';

export default function VolunteerTaskRoute() {
  const { taskId = '' } = useLocalSearchParams<{ taskId?: string }>();
  const { location } = useLocation();
  const [step, setStep] = useState<RouteStep>('pickup');
  const taskQuery = useQuery({
    queryKey: ['volunteer-task', taskId],
    queryFn: async () => (await api.get<VolunteerTask>(`/tasks/${taskId}`)).data,
    enabled: !!taskId,
  });

  if (!taskId) {
    return (
      <Screen padded>
        <Card style={{ alignItems: 'center', gap: 12 }}>
          <Text variant="bodyS" center>Không tìm thấy mã nhiệm vụ.</Text>
          <Button label="Quay lại" size="S" onPress={() => router.back()} />
        </Card>
      </Screen>
    );
  }
  if (taskQuery.isLoading) return <Loading />;
  if (taskQuery.isError || !taskQuery.data) {
    return (
      <Screen padded>
        <Card style={{ alignItems: 'center', gap: 12 }}>
          <Text color={colors.error} center>{errorMessage(taskQuery.error)}</Text>
          <Button label="Thử lại" size="S" variant="secondary" onPress={() => taskQuery.refetch()} />
        </Card>
      </Screen>
    );
  }

  const task = taskQuery.data;
  const isPickup = step === 'pickup';
  const address = isPickup
    ? task.fromAddress || task.store?.address || 'Địa chỉ nhận chưa cập nhật'
    : task.toAddress || task.toName || 'Địa chỉ giao chưa cập nhật';
  const distance = task.distanceKm ? num(task.distanceKm) : undefined;
  const estimatedMinutes = task.distanceKm ? Math.max(3, Math.round(task.distanceKm * 4)) : undefined;

  const callStore = async () => {
    const phone = task.store?.phone;
    if (!phone) {
      Alert.alert('Chưa có số điện thoại', 'Thông tin liên hệ của cửa hàng chưa được cập nhật.');
      return;
    }
    try {
      await Linking.openURL(`tel:${phone}`);
    } catch (error) {
      Alert.alert('Không thể gọi điện', errorMessage(error));
    }
  };

  const advance = () => {
    if (isPickup) {
      setStep('delivery');
      return;
    }
    router.push({ pathname: '/volunteer/confirm-delivery', params: { taskId: task._id } });
  };

  if (task.status !== 'ongoing') {
    return (
      <Screen padded>
        <Card style={{ alignItems: 'center', gap: 12 }}>
          <Text variant="h3" center>Nhiệm vụ chưa được nhận</Text>
          <Text variant="bodyS" color={colors.textSecondary} center>
            Hãy xác nhận nhận nhiệm vụ trước khi bắt đầu lộ trình.
          </Text>
          <Button
            label="Xem chi tiết nhiệm vụ"
            size="S"
            onPress={() => router.replace({ pathname: '/volunteer/task-details', params: { taskId } })}
          />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen padded={false} edges={['top', 'bottom']}>
      <View style={{ flex: 1 }}>
        <VolunteerTaskMap
          key={step}
          tasks={[task]}
          selectedId={task._id}
          currentLocation={location}
          style={{ flex: 1, borderRadius: 0 }}
        />

        <Row gap={10} style={{ position: 'absolute', top: 8, left: 20, right: 20, padding: 12, borderRadius: radius.lg, backgroundColor: colors.primary500, ...shadow.card }}>
          <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface }}>
            <Text variant="bodySMedium" color={colors.primary500}>{isPickup ? '1' : '2'}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="caption" color={colors.onPrimary}>
              Bước {isPickup ? '1/2 · Đến lấy đồ tại cửa hàng' : '2/2 · Đến trao suất ăn'}
            </Text>
            <Text variant="bodySMedium" color={colors.onPrimary} numberOfLines={1}>
              {address}
            </Text>
          </View>
        </Row>

        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            gap: 14,
            paddingHorizontal: 20,
            paddingTop: 16,
            paddingBottom: 16,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            backgroundColor: colors.surface,
            ...shadow.card,
          }}
        >
          <Row gap={8}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="h2">{estimatedMinutes ? `~${estimatedMinutes} phút · ${distance} km` : 'Đang tính lộ trình'}</Text>
              <Text variant="bodyS" color={colors.textSecondary}>
                Xe máy · ETA chỉ là ước tính
              </Text>
            </View>
            <IconButton
              icon={Phone}
              size={20}
              color={colors.primary500}
              bg={colors.primary50}
              onPress={callStore}
              style={{ width: 44, height: 44 }}
            />
          </Row>
          <Row gap={10} style={{ padding: 10, borderRadius: radius.md, backgroundColor: colors.bg }}>
            <PackageIcon />
            <Text variant="caption" numberOfLines={2} style={{ flex: 1 }}>
              {isPickup ? `Nhận ${task.items || `${task.meals} suất ăn`}` : `Trao ${task.meals} suất ăn tại ${task.toName ?? 'điểm phát'}`}
            </Text>
          </Row>
          <Button
            label={isPickup ? 'Tôi đã lấy đồ' : 'Tôi đã trao suất ăn'}
            onPress={advance}
          />
        </View>
      </View>
    </Screen>
  );
}

function PackageIcon() {
  return <PackageCheck size={18} color={colors.primary500} />;
}
