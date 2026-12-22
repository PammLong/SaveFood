import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, errorMessage } from '@/api/client';
import type { Store } from '@/api/types';
import { Button, Input, Row, Screen, Text, TopAppBar } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { colors } from '@/theme';

type StoreRegistration = {
  name: string;
  category: string;
  address: string;
  phone: string;
  description: string;
};

const EMPTY_FORM: StoreRegistration = {
  name: '',
  category: '',
  address: '',
  phone: '',
  description: '',
};

export default function StoreRegistrationScreen() {
  const [form, setForm] = useState<StoreRegistration>(EMPTY_FORM);
  const [formError, setFormError] = useState<string>();
  const { refresh } = useAuth();
  const queryClient = useQueryClient();

  const registerMutation = useMutation({
    mutationFn: async (body: StoreRegistration) =>
      (await api.post<Store>('/stores/mine', body)).data,
    onSuccess: async () => {
      try {
        await refresh();
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ['store-profile'] }),
          queryClient.invalidateQueries({ queryKey: ['store-dashboard'] }),
        ]);
        router.replace('/store/dashboard');
      } catch (error) {
        Alert.alert(
          'Đã tạo cửa hàng',
          `Không tải lại được thông tin tài khoản. Vui lòng thử làm mới trang cửa hàng. ${errorMessage(error)}`,
        );
      }
    },
    onError: (error) => Alert.alert('Không thể đăng ký cửa hàng', errorMessage(error)),
  });

  const setField = (field: keyof StoreRegistration) => (value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFormError(undefined);
  };
  const submit = () => {
    if (form.name.trim().length < 2) return setFormError('Vui lòng nhập tên cửa hàng.');
    if (!form.address.trim()) return setFormError('Vui lòng nhập địa chỉ cửa hàng.');
    registerMutation.mutate({
      name: form.name.trim(),
      category: form.category.trim(),
      address: form.address.trim(),
      phone: form.phone.trim(),
      description: form.description.trim(),
    });
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen
        header={<TopAppBar title="Đăng ký cửa hàng" />}
        scroll
        contentStyle={{ paddingTop: 12, paddingBottom: 24, gap: 16 }}
      >
        <View style={{ gap: 6 }}>
          <Text variant="h1">Trở thành đối tác</Text>
          <Text variant="bodyS" color={colors.textSecondary}>
            Chia sẻ thực phẩm còn ngon cuối ngày và giảm lãng phí cùng FoodSave.
          </Text>
        </View>
        <Input
          label="Tên cửa hàng"
          value={form.name}
          onChangeText={setField('name')}
          placeholder="Ví dụ: Tiệm Bánh Sông Hàn"
          autoCapitalize="words"
        />
        <Input
          label="Danh mục"
          value={form.category}
          onChangeText={setField('category')}
          placeholder="Ví dụ: Bánh ngọt"
        />
        <Input
          label="Địa chỉ"
          value={form.address}
          onChangeText={setField('address')}
          placeholder="Số nhà, đường, quận, thành phố"
          multiline
        />
        <Input
          label="Số điện thoại cửa hàng"
          value={form.phone}
          onChangeText={setField('phone')}
          placeholder="0905 123 456"
          keyboardType="phone-pad"
        />
        <Input
          label="Giới thiệu cửa hàng"
          value={form.description}
          onChangeText={setField('description')}
          placeholder="Chia sẻ vài nét về cửa hàng của bạn"
          multiline
        />
        {formError ? <Text variant="caption" color={colors.error}>{formError}</Text> : null}
        <Row style={{ marginTop: 4 }}>
          <Text variant="caption" color={colors.textSecondary}>
            Giờ mở cửa mặc định có thể được cập nhật sau khi đăng ký.
          </Text>
        </Row>
        <Button
          label="Tạo hồ sơ cửa hàng"
          loading={registerMutation.isPending}
          onPress={submit}
        />
      </Screen>
    </KeyboardAvoidingView>
  );
}
