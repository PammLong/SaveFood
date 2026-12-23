import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { HeartHandshake } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { User } from '@/api/types';
import { Button, Checkbox, Chip, Footer, Input, Loading, Row, Screen, Text, TopAppBar } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { colors, radius } from '@/theme';

const AREAS = ['Hải Châu', 'Thanh Khê', 'Sơn Trà', 'Cẩm Lệ'];
const VEHICLES = ['Xe máy', 'Xe đạp', 'Đi bộ'];
const AVAILABILITY = ['Tối T2–T6', 'Cuối tuần', 'Sáng sớm'];
type VolunteerProfileForm = Pick<User, 'name' | 'phone' | 'vehicle' | 'area'>;
type ContactForm = { name: string; phone: string };

export default function VolunteerOnboard() {
  const { user, ready, refresh } = useAuth();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<ContactForm>({ name: '', phone: '' });
  const [areas, setAreas] = useState<string[]>(['Hải Châu', 'Sơn Trà']);
  const [vehicle, setVehicle] = useState('Xe máy');
  const [availability, setAvailability] = useState<string[]>(['Tối T2–T6', 'Cuối tuần']);
  const [commitment, setCommitment] = useState(false);
  const [formError, setFormError] = useState<string>();

  useEffect(() => {
    if (!user) return;
    setForm({
      name: user.name ?? '',
      phone: user.phone ?? '',
    });
    const savedAreas = AREAS.filter((area) => user.area?.includes(area));
    if (savedAreas.length) setAreas(savedAreas);
    if (VEHICLES.includes(user.vehicle ?? '')) setVehicle(user.vehicle ?? 'Xe máy');
  }, [user]);

  const profileMutation = useMutation({
    mutationFn: async (body: VolunteerProfileForm) =>
      (await api.patch<{ user: User }>('/users/me', body)).data.user,
    onSuccess: async () => {
      let refreshError: string | undefined;
      try {
        await refresh();
      } catch (error) {
        refreshError = errorMessage(error);
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['volunteer-tasks'] }),
        queryClient.invalidateQueries({ queryKey: ['volunteer-task-stats'] }),
      ]);
      router.replace('/volunteer/tasks');
      if (refreshError) Alert.alert('Đã lưu hồ sơ', `Không thể làm mới thông tin tài khoản. ${refreshError}`);
    },
    onError: (error) => Alert.alert('Không thể cập nhật hồ sơ', errorMessage(error)),
  });

  const setField = (field: keyof ContactForm) => (value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFormError(undefined);
  };

  const toggleArea = (area: string) => {
    setAreas((current) => current.includes(area) ? current.filter((value) => value !== area) : [...current, area]);
    setFormError(undefined);
  };
  const toggleAvailability = (time: string) => {
    setAvailability((current) => current.includes(time) ? current.filter((value) => value !== time) : [...current, time]);
    setFormError(undefined);
  };

  const submit = () => {
    if (form.name.trim().length < 2) return setFormError('Vui lòng nhập họ tên hợp lệ.');
    if (!/^0\d{9}$/.test(form.phone.replace(/\s/g, ''))) return setFormError('Số điện thoại gồm 10 số, bắt đầu bằng 0.');
    if (!vehicle) return setFormError('Vui lòng chọn phương tiện di chuyển.');
    if (!areas.length) return setFormError('Vui lòng chọn ít nhất một khu vực hoạt động.');
    if (!availability.length) return setFormError('Vui lòng chọn ít nhất một khung thời gian rảnh.');
    if (!commitment) return setFormError('Vui lòng xác nhận cam kết vệ sinh thực phẩm.');
    profileMutation.mutate({
      name: form.name.trim(),
      phone: form.phone.replace(/\s/g, ''),
      vehicle,
      area: areas.join(', '),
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
        contentStyle={{ paddingTop: 4, paddingBottom: 16, gap: 12 }}
        footer={
          <Footer>
            <Button label="Đăng ký" loading={profileMutation.isPending} onPress={submit} />
          </Footer>
        }
      >
        <Row gap={12} style={{ padding: 14, borderRadius: radius.lg, backgroundColor: colors.accent50 }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.accent500, alignItems: 'center', justifyContent: 'center' }}>
            <HeartHandshake size={24} color={colors.onPrimary} />
          </View>
          <Text variant="bodyS" style={{ flex: 1 }}>
            Mỗi chuyến giao giúp hàng chục người có bữa ăn no. Bạn cũng được cấp giấy chứng nhận giờ tình nguyện.
          </Text>
        </Row>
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
        <View style={{ gap: 8 }}>
          <Text variant="bodySMedium">Khu vực hoạt động</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {AREAS.map((area) => (
              <Chip key={area} label={area} selected={areas.includes(area)} onPress={() => toggleArea(area)} />
            ))}
          </View>
        </View>
        <View style={{ gap: 8 }}>
          <Text variant="bodySMedium">Phương tiện</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {VEHICLES.map((option) => (
              <Chip
                key={option}
                label={option}
                selected={vehicle === option}
                onPress={() => {
                  setVehicle(option);
                  setFormError(undefined);
                }}
              />
            ))}
          </View>
        </View>
        <View style={{ gap: 8 }}>
          <Text variant="bodySMedium">Thời gian rảnh</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {AVAILABILITY.map((time) => (
              <Chip key={time} label={time} selected={availability.includes(time)} onPress={() => toggleAvailability(time)} />
            ))}
          </View>
        </View>
        <View>
          <Row gap={10} style={{ alignItems: 'flex-start' }}>
            <Checkbox
              checked={commitment}
              onPress={() => {
                setCommitment((current) => !current);
                setFormError(undefined);
              }}
            />
            <Text variant="bodyS" style={{ flex: 1 }}>
              Tôi cam kết giữ vệ sinh thực phẩm và trao tận tay người nhận.
            </Text>
          </Row>
        </View>
        {formError ? <Text variant="caption" color={colors.error}>{formError}</Text> : null}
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
