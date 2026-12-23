import { useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { Camera, HeartHandshake, Minus, Plus } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { VolunteerTask } from '@/api/types';
import { Button, Card, Checkbox, Footer, Input, Loading, Row, Screen, Text, TopAppBar } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { colors, radius } from '@/theme';

export default function ConfirmDelivery() {
  const { taskId = '' } = useLocalSearchParams<{ taskId?: string }>();
  const { refresh } = useAuth();
  const queryClient = useQueryClient();
  const [count, setCount] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const [privacy, setPrivacy] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const taskQuery = useQuery({
    queryKey: ['volunteer-task', taskId],
    queryFn: async () => (await api.get<VolunteerTask>(`/tasks/${taskId}`)).data,
    enabled: !!taskId,
  });
  const complete = useMutation({
    mutationFn: async (mealsDelivered: number) => api.post(`/tasks/${taskId}/complete`, { note: note.trim() || 'Đã trao suất ăn cho người nhận.', mealsDelivered }),
    onSuccess: async (_data, mealsDelivered) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['volunteer-tasks'] }),
        queryClient.invalidateQueries({ queryKey: ['volunteer-task-stats'] }),
        queryClient.invalidateQueries({ queryKey: ['volunteer-task', taskId] }),
      ]);
      try { await refresh(); } catch (error) { Alert.alert('Đã hoàn thành nhiệm vụ', errorMessage(error)); }
      router.replace({ pathname: '/volunteer/completed', params: { taskId, meals: String(mealsDelivered) } });
    },
    onError: (error) => Alert.alert('Không thể hoàn thành nhiệm vụ', errorMessage(error)),
  });
  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return Alert.alert('Cần quyền máy ảnh', 'Cho phép FoodSave dùng máy ảnh để ghi nhận việc trao suất ăn.');
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [4, 3], quality: 0.8 });
    if (!result.canceled) setPhoto(result.assets[0].uri);
  };
  if (taskQuery.isLoading) return <Loading />;
  if (!taskQuery.data) return <Screen header={<TopAppBar title="Xác nhận trao suất ăn" />}><Card><Text>Không tải được nhiệm vụ.</Text><Button label="Thử lại" size="S" onPress={() => taskQuery.refetch()} /></Card></Screen>;
  const task = taskQuery.data;
  const recipientCount = count ?? task.meals;
  return (
    <Screen padded={false} header={<TopAppBar title="Xác nhận trao suất ăn" />}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 20, gap: 12 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Row gap={10} style={{ padding: 12, borderRadius: radius.md, backgroundColor: colors.accent50 }}>
            <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: colors.accent500, alignItems: 'center', justifyContent: 'center' }}><Text variant="captionMedium" color={colors.onPrimary}>2</Text></View>
            <Text variant="bodySMedium" color={colors.accent500} style={{ flex: 1 }}>Bước 2/2 · Trao suất ăn tại {task.toName || 'điểm nhận'}</Text>
          </Row>
          <Text variant="bodySMedium">Ảnh khi trao suất ăn</Text>
          <Pressable onPress={takePhoto} accessibilityRole="button" accessibilityLabel="Chụp lại ảnh trao suất ăn">
            <View style={{ height: 180, borderRadius: radius.lg, backgroundColor: colors.accent50, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
              {photo ? <Image source={{ uri: photo }} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : <View style={{ alignItems: 'center', gap: 8 }}><HeartHandshake size={42} color={colors.accent500} /><Text variant="caption" color={colors.textSecondary}>Ảnh minh họa trao suất ăn</Text></View>}
              <View style={{ position: 'absolute', right: 12, bottom: 12, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: colors.surface }}><Camera size={16} color={colors.accent500} /><Text variant="captionMedium" color={colors.accent500}>Chụp lại</Text></View>
            </View>
          </Pressable>
          <Card style={{ paddingVertical: 10 }}>
            <Row between>
              <View style={{ flex: 1 }}><Text variant="bodySMedium">Số người đã nhận</Text><Text variant="caption" color={colors.textSecondary}>Dự kiến {task.meals} suất</Text></View>
              <Row gap={12}>
                <Pressable onPress={() => setCount((value) => Math.max(0, (value ?? task.meals) - 1))} style={stepper}><Minus size={16} color={colors.primary500} /></Pressable>
                <Text variant="h3">{recipientCount}</Text>
                <Pressable onPress={() => setCount((value) => (value ?? task.meals) + 1)} style={stepper}><Plus size={16} color={colors.primary500} /></Pressable>
              </Row>
            </Row>
          </Card>
          <Input label="Ghi chú / xác nhận ký nhận" placeholder="Ví dụ: Đã trao đủ suất, người nhận đã ký..." value={note} onChangeText={setNote} multiline />
          <Row gap={10} style={{ alignItems: 'flex-start', paddingVertical: 4 }}>
            <Checkbox checked={privacy} onPress={() => setPrivacy((value) => !value)} />
            <Text variant="caption" style={{ flex: 1 }}>Ảnh không chụp rõ mặt người nhận (bảo vệ quyền riêng tư)</Text>
          </Row>
        </ScrollView>
        <Footer style={{ borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface }}>
          <Button label="Hoàn thành nhiệm vụ" loading={complete.isPending} disabled={!privacy} onPress={() => complete.mutate(recipientCount)} />
        </Footer>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const stepper = { width: 32, height: 32, borderRadius: 16, alignItems: 'center' as const, justifyContent: 'center' as const, backgroundColor: colors.primary50 };
