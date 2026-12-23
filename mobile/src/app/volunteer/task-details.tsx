import { useState, type ReactNode } from 'react';
import { Alert, Modal, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { HeartHandshake, Info, Store } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { VolunteerTask } from '@/api/types';
import { Button, Card, Checkbox, Footer, Loading, Row, Screen, Text, TopAppBar } from '@/components/ui';
import { VolunteerTaskMap } from '@/components/volunteer-task-map';
import { useAuth } from '@/context/auth';
import { useLocation } from '@/context/location';
import { colors, radius } from '@/theme';
import { num } from '@/utils/format';

const COMMITMENTS = [
  'Tôi sẽ đến lấy đồ đúng giờ',
  'Tôi sẽ chụp ảnh khi trao suất ăn',
  'Tôi sẽ báo lại nếu không thể tiếp tục',
];

export default function VolunteerTaskDetails() {
  const { taskId = '' } = useLocalSearchParams<{ taskId?: string }>();
  const { user } = useAuth();
  const { location } = useLocation();
  const queryClient = useQueryClient();
  const [confirmVisible, setConfirmVisible] = useState(false);
  const taskQuery = useQuery({
    queryKey: ['volunteer-task', taskId],
    queryFn: async () => (await api.get<VolunteerTask>(`/tasks/${taskId}`)).data,
    enabled: !!taskId,
  });
  const acceptMutation = useMutation({
    mutationFn: async (id: string) => api.post(`/tasks/${id}/accept`),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['volunteer-tasks'] }),
        queryClient.invalidateQueries({ queryKey: ['volunteer-task-stats'] }),
        queryClient.invalidateQueries({ queryKey: ['volunteer-task', taskId] }),
      ]);
      setConfirmVisible(false);
      router.replace({ pathname: '/volunteer/task-route', params: { taskId } });
    },
    onError: (error) => {
      setConfirmVisible(false);
      Alert.alert('Không thể nhận nhiệm vụ', errorMessage(error));
    },
  });

  if (!taskId) {
    return (
      <Screen header={<TopAppBar title="Chi tiết nhiệm vụ" />}>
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
      <Screen header={<TopAppBar title="Chi tiết nhiệm vụ" />}>
        <Card style={{ alignItems: 'center', gap: 12 }}>
          <Text color={colors.error} center>{errorMessage(taskQuery.error)}</Text>
          <Button label="Thử lại" size="S" variant="secondary" onPress={() => taskQuery.refetch()} />
        </Card>
      </Screen>
    );
  }

  const task = taskQuery.data;
  const itemCount = task.meals;
  const estimatedKg = task.meals ? num(task.meals / 3) : undefined;
  const isAvailable = task.status === 'available';

  return (
    <>
      <Screen
        header={<TopAppBar title="Chi tiết nhiệm vụ" />}
        scroll
        contentStyle={{ paddingTop: 4, paddingBottom: 16, gap: 12 }}
        footer={
          <Footer
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              borderTopWidth: 1,
              borderTopColor: colors.border,
              backgroundColor: colors.surface,
              paddingTop: 12,
            }}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="caption" color={colors.textSecondary}>Phần thưởng</Text>
              <Text variant="bodySMedium" color={colors.primary500}>
                +{num(task.hours ?? 1)} giờ · +100 điểm
              </Text>
            </View>
            <Button
              label={isAvailable ? 'Nhận nhiệm vụ' : 'Tiếp tục lộ trình'}
              onPress={() => {
                if (isAvailable) setConfirmVisible(true);
                else router.push({ pathname: '/volunteer/task-route', params: { taskId } });
              }}
              loading={acceptMutation.isPending}
              style={{ flex: 1 }}
            />
          </Footer>
        }
      >
        <VolunteerTaskMap
          tasks={[task]}
          selectedId={task._id}
          currentLocation={location}
          style={{ height: 120, borderRadius: radius.lg }}
        />

        <Card style={{ gap: 12, padding: 14 }}>
          <TaskStop
            color={colors.primary500}
            icon={<Store size={18} color={colors.onPrimary} />}
            step="1 · Lấy đồ"
            title={task.store?.name ?? 'Cửa hàng'}
            address={task.fromAddress || task.store?.address || 'Chưa có địa chỉ nhận'}
            time={task.pickupTime ? `Trước ${task.pickupTime}` : 'Giờ nhận chưa cập nhật'}
          />
          <TaskStop
            color={colors.accent500}
            icon={<HeartHandshake size={18} color={colors.onPrimary} />}
            step="2 · Trao suất ăn"
            title={task.toName ?? 'Điểm phát'}
            address={task.toAddress || 'Chưa có địa chỉ giao'}
            time="Sau khi nhận đồ"
          />
        </Card>

        <Card style={{ gap: 8, padding: 14 }}>
          <Text variant="bodySMedium">Đồ ăn cần giao</Text>
          <Row between>
            <Text variant="bodyS" color={colors.textSecondary} style={{ flex: 1 }}>
              {task.items || task.title}
            </Text>
            <Text variant="bodySMedium">{itemCount} suất</Text>
          </Row>
          <Row between>
            <Text variant="bodyS" color={colors.textSecondary}>Ước tính demo (3 suất/kg)</Text>
            <Text variant="bodySMedium" color={colors.accent500}>
              {estimatedKg ? `≈ ${estimatedKg} kg` : 'Chưa có dữ liệu'}
            </Text>
          </Row>
        </Card>

        <Row gap={8} style={{ alignItems: 'flex-start' }}>
          <Info size={16} color={colors.textSecondary} />
          <Text variant="caption" color={colors.textSecondary} style={{ flex: 1 }}>
            Cần {user?.vehicle || 'xe máy'} · nên mang túi giữ nhiệt
          </Text>
        </Row>
      </Screen>

      <AcceptTaskSheet
        task={task}
        visible={confirmVisible}
        loading={acceptMutation.isPending}
        onClose={() => setConfirmVisible(false)}
        onConfirm={() => acceptMutation.mutate(task._id)}
      />
    </>
  );
}

function TaskStop({
  color,
  icon,
  step,
  title,
  address,
  time,
}: {
  color: string;
  icon: ReactNode;
  step: string;
  title: string;
  address: string;
  time: string;
}) {
  return (
    <Row gap={12} style={{ alignItems: 'flex-start' }}>
      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
        {icon}
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="captionMedium" color={color}>{step}</Text>
        <Text variant="bodySMedium">{title}</Text>
        <Text variant="caption" color={colors.textSecondary}>{address}</Text>
        <Text variant="captionMedium">{time}</Text>
      </View>
    </Row>
  );
}

function AcceptTaskSheet({
  task,
  visible,
  loading,
  onClose,
  onConfirm,
}: {
  task: VolunteerTask;
  visible: boolean;
  loading: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const [checked, setChecked] = useState([false, false, false]);
  const allChecked = checked.every(Boolean);
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: colors.overlay }}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Đóng xác nhận" />
        <View
          style={{
            gap: 14,
            paddingHorizontal: 20,
            paddingTop: 12,
            paddingBottom: 24,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            backgroundColor: colors.surface,
          }}
        >
          <View style={{ width: 40, height: 4, borderRadius: 2, alignSelf: 'center', backgroundColor: colors.border }} />
          <View style={{ width: 64, height: 64, borderRadius: 32, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent50 }}>
            <HeartHandshake size={32} color={colors.accent500} />
          </View>
          <Text variant="h2" center>Nhận nhiệm vụ này?</Text>
          <Text variant="bodyS" color={colors.textSecondary} center>
            Bạn cần đến {task.store?.name ?? 'cửa hàng'}{task.pickupTime ? ` trước ${task.pickupTime}` : ''} và trao {task.meals} suất ăn tại {task.toName ?? 'điểm phát'}.
          </Text>
          <View style={{ gap: 10, padding: 14, borderRadius: 14, backgroundColor: colors.bg }}>
            {COMMITMENTS.map((commitment, index) => (
              <Row key={commitment} gap={10}>
                <Checkbox
                  checked={checked[index]}
                  onPress={() => setChecked((current) => current.map((value, i) => i === index ? !value : value))}
                />
                <Text variant="bodyS" style={{ flex: 1 }}>{commitment}</Text>
              </Row>
            ))}
          </View>
          <Button label="Xác nhận nhận nhiệm vụ" loading={loading} disabled={!allChecked} onPress={onConfirm} />
          <Button label="Để sau" variant="secondary" disabled={loading} onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}
