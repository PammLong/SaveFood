import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, errorMessage } from '@/api/client';
import type { User } from '@/api/types';
import { Button, Input, Loading, Screen, Text, TopAppBar } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { colors } from '@/theme';

type VolunteerProfileForm = {
  name: string;
  phone: string;
  vehicle: string;
  area: string;
};

export default function VolunteerOnboard() {
  const { user, ready, refresh } = useAuth();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<VolunteerProfileForm>({ name: '', phone: '', vehicle: '', area: '' });
  const [formError, setFormError] = useState<string>();

  useEffect(() => {
    if (!user) return;
    setForm({
      name: user.name ?? '',
      phone: user.phone ?? '',
      vehicle: user.vehicle ?? '',
      area: user.area ?? '',
    });
  }, [user]);

  const profileMutation = useMutation({
    mutationFn: async (body: VolunteerProfileForm) =>
      (await api.patch<{ user: User }>('/users/me', body)).data.user,
    onSuccess: async () => {
      try {
        await refresh();
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ['volunteer-tasks'] }),
          queryClient.invalidateQueries({ queryKey: ['volunteer-task-stats'] }),
        ]);
        router.replace('/volunteer/tasks');
      } catch (error) {
        Alert.alert(
          'Đã lưu hồ sơ',
          `Không thể làm mới thông tin tài khoản. Vui lòng thử lại. ${errorMessage(error)}`,
        );
      }
    },
    onError: (error) => Alert.alert('Không thể cập nhật hồ sơ', errorMessage(error)),
  });

  const setField = (field: keyof VolunteerProfileForm) => (value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFormError(undefined);
  };

  const submit = () => {
    if (form.name.trim().length < 2) return setFormError('Vui lòng nhập họ tên hợp lệ.');
    if (!form.vehicle.trim()) return setFormError('Vui lòng cho biết phương tiện di chuyển.');
    if (!form.area.trim()) return setFormError('Vui lòng nhập khu vực bạn có thể hỗ trợ.');
    profileMutation.mutate({
      name: form.name.trim(),
      phone: form.phone.trim(),
      vehicle: form.vehicle.trim(),
      area: form.area.trim(),
    });
  };

  if (!ready) return <Loading />;

  if (!user) {
    return (
      <Screen header={<TopAppBar title="Đăng ký tình nguyện viên" />} padded>
        <CardFallback />
      </Screen>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen
        header={<TopAppBar title="Đăng ký tình nguyện viên" />}
        scroll
        contentStyle={{ paddingTop: 12, paddingBottom: 24, gap: 16 }}
      >
        <View style={{ gap: 6 }}>
          <Text variant="h1">Cùng FoodSave sẻ chia</Text>
          <Text variant="bodyS" color={colors.textSecondary}>
            Cập nhật thông tin để chúng tôi kết nối bạn với các nhiệm vụ phù hợp.
          </Text>
        </View>
        <Input
          label="Họ và tên"
          value={form.name}
          onChangeText={setField('name')}
          placeholder="Nguyễn Minh Anh"
          autoCapitalize="words"
        />
        <Input
          label="Số điện thoại"
          value={form.phone}
          onChangeText={setField('phone')}
          placeholder="0905 123 456"
          keyboardType="phone-pad"
        />
        <Input
          label="Phương tiện di chuyển"
          value={form.vehicle}
          onChangeText={setField('vehicle')}
          placeholder="Ví dụ: Xe máy, xe đạp"
          autoCapitalize="sentences"
        />
        <Input
          label="Khu vực có thể hỗ trợ"
          value={form.area}
          onChangeText={setField('area')}
          placeholder="Ví dụ: Hải Châu, Đà Nẵng"
          autoCapitalize="sentences"
        />
        {formError ? <Text variant="caption" color={colors.error}>{formError}</Text> : null}
        <Button
          label="Lưu hồ sơ và tiếp tục"
          loading={profileMutation.isPending}
          onPress={submit}
        />
      </Screen>
    </KeyboardAvoidingView>
  );
}

function CardFallback() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
      <Text variant="bodySMedium">Vui lòng đăng nhập để cập nhật hồ sơ.</Text>
      <Button label="Đăng nhập" size="S" onPress={() => router.replace('/(auth)/login')} />
    </View>
  );
}
