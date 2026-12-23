import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, errorMessage } from '@/api/client';
import type { Store } from '@/api/types';
import { Button, Chip, Footer, Input, Screen, Text, TopAppBar } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { colors } from '@/theme';

type StoreRegistration = {
  name: string;
  category: string;
  address: string;
  phone: string;
};

const EMPTY_FORM: StoreRegistration = {
  name: '',
  category: '',
  address: '',
  phone: '',
};

const CATEGORIES = ['Tiệm bánh', 'Nhà hàng', 'Quán cơm', 'Siêu thị', 'Cà phê'];

function Stepper() {
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {[0, 1, 2].map((step) => (
          <View key={step} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: step === 0 ? colors.primary500 : colors.border }} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        <Text variant="captionMedium" color={colors.primary500}>Bước 1/3</Text>
        <Text variant="caption" color={colors.textSecondary}>· Thông tin cửa hàng</Text>
      </View>
    </View>
  );
}

export default function StoreRegistrationScreen() {
  const [form, setForm] = useState<StoreRegistration>(EMPTY_FORM);
  const [formError, setFormError] = useState<string>();
  const { user, store, refresh } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!store) return;
    setForm({
      name: store.name ?? '',
      category: store.category ?? '',
      address: store.address ?? '',
      phone: store.phone ?? '',
    });
  }, [store]);

  const registerMutation = useMutation({
    mutationFn: async (body: StoreRegistration) => {
      const { data } = store
        ? await api.patch<Store>('/stores/mine', body)
        : await api.post<Store>('/stores/mine', body);
      return data;
    },
    onSuccess: async () => {
      try {
        await refresh();
      } catch (error) {
        Alert.alert('Đã lưu thông tin cửa hàng', `Không tải lại được hồ sơ tài khoản: ${errorMessage(error)}`);
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['store-profile'] }),
        queryClient.invalidateQueries({ queryKey: ['store-dashboard'] }),
      ]);
      router.push('/store/onboard/documents');
    },
  });

  const setField = (field: keyof StoreRegistration) => (value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFormError(undefined);
  };

  const submit = () => {
    if (form.name.trim().length < 2) return setFormError('Vui lòng nhập tên cửa hàng.');
    if (!form.category) return setFormError('Vui lòng chọn loại hình kinh doanh.');
    if (!form.address.trim()) return setFormError('Vui lòng nhập địa chỉ cửa hàng.');
    if (!form.phone.trim()) return setFormError('Vui lòng nhập số điện thoại cửa hàng.');
    setFormError(undefined);
    registerMutation.mutate({
      name: form.name.trim(),
      category: form.category,
      address: form.address.trim(),
      phone: form.phone.trim(),
    });
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen
        header={<TopAppBar title="Đăng ký đối tác" />}
        scroll
        contentStyle={{ paddingTop: 4, paddingBottom: 16, gap: 14 }}
        footer={
          <Footer style={{ backgroundColor: colors.surface }}>
            <Button label="Tiếp tục" loading={registerMutation.isPending} onPress={submit} />
          </Footer>
        }
      >
        <Stepper />
        <Text variant="h2">Cùng FoodSave biến đồ ăn dư thành doanh thu</Text>

        <Input
          label="Tên cửa hàng"
          value={form.name}
          onChangeText={setField('name')}
          placeholder="Nhập tên cửa hàng"
          autoCapitalize="words"
        />

        <View style={{ gap: 8 }}>
          <Text variant="bodySMedium">Loại hình kinh doanh</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {CATEGORIES.map((category) => (
              <Chip
                key={category}
                label={category}
                selected={form.category === category}
                onPress={() => setField('category')(category)}
              />
            ))}
          </View>
        </View>

        <Input
          label="Địa chỉ"
          value={form.address}
          onChangeText={setField('address')}
          placeholder="Số nhà, đường, quận, thành phố"
        />
        <Input
          label="Số điện thoại"
          value={form.phone}
          onChangeText={setField('phone')}
          placeholder="Nhập số điện thoại cửa hàng"
          keyboardType="phone-pad"
        />
        <Input
          label="Email liên hệ"
          value={user?.email ?? ''}
          editable={false}
          placeholder="Email tài khoản"
          helper="Email lấy từ tài khoản đăng nhập và chưa thể thay đổi tại đây."
          keyboardType="email-address"
        />

        {formError ? <Text variant="caption" color={colors.error}>{formError}</Text> : null}
        {registerMutation.isError ? <Text variant="caption" color={colors.error}>{errorMessage(registerMutation.error)}</Text> : null}
      </Screen>
    </KeyboardAvoidingView>
  );
}
