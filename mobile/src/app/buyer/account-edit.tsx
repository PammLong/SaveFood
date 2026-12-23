import { useEffect, useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Camera, UserRound } from 'lucide-react-native';
import { api, errorMessage, imageUrl } from '@/api/client';
import type { User } from '@/api/types';
import { Button, Chip, Footer, Input, Loading, Screen, Text, TopAppBar } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { colors, radius } from '@/theme';
import { initials } from '@/utils/format';
import { useMutation } from '@tanstack/react-query';

const GENDERS = ['Nam', 'Nữ', 'Khác'];

function displayBirthday(value?: string) {
  if (!value) return '';
  const date = value.slice(0, 10);
  const match = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : value;
}

function toBirthday(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return '';
  const displayMatch = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  const iso = displayMatch ? `${displayMatch[3]}-${displayMatch[2]}-${displayMatch[1]}` : trimmed;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const date = new Date(`${iso}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== iso ? null : iso;
}

function avatarUri(value?: string) {
  if (!value) return undefined;
  return /^(file|blob|data):/.test(value) ? value : imageUrl(value);
}

export default function EditBuyerAccount() {
  const { user, ready, setUser } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [birthday, setBirthday] = useState(displayBirthday(user?.birthday));
  const [gender, setGender] = useState(user?.gender ?? '');
  const [avatarPreview, setAvatarPreview] = useState<string>();
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    setName(user?.name ?? '');
    setPhone(user?.phone ?? '');
    setBirthday(displayBirthday(user?.birthday));
    setGender(user?.gender ?? '');
  }, [user]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const birthdayValue = toBirthday(birthday);
      if (birthdayValue === null) throw new Error('Ngày sinh cần theo định dạng DD/MM/YYYY.');
      if (!name.trim()) throw new Error('Vui lòng nhập họ tên.');
      const { data } = await api.patch<{ user: User }>('/users/me', {
        name: name.trim(),
        phone: phone.trim(),
        gender,
        birthday: birthdayValue,
      });
      return data.user;
    },
    onSuccess: (updatedUser) => {
      setUser({ ...updatedUser, ...(avatarPreview ? { avatar: avatarPreview } : {}) });
      router.back();
    },
  });

  const pickAvatar = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!result.canceled) setAvatarPreview(result.assets[0].uri);
    } catch (error) {
      Alert.alert('Không thể chọn ảnh', errorMessage(error));
    }
  };

  if (!ready) return <Loading />;
  if (!user) {
    return (
      <Screen header={<TopAppBar title="Chỉnh sửa hồ sơ" onBack={() => router.back()} />}>
        <Text variant="bodyS">Vui lòng đăng nhập để chỉnh sửa hồ sơ.</Text>
      </Screen>
    );
  }

  const avatar = avatarUri(avatarPreview ?? user.avatar);
  const submit = () => {
    setValidationError('');
    if (!name.trim()) {
      setValidationError('Vui lòng nhập họ tên.');
      return;
    }
    if (toBirthday(birthday) === null) {
      setValidationError('Ngày sinh cần theo định dạng DD/MM/YYYY.');
      return;
    }
    saveMutation.mutate();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen
        scroll
        contentStyle={{ paddingTop: 8, paddingBottom: 24, gap: 18 }}
        header={<TopAppBar title="Chỉnh sửa hồ sơ" onBack={() => router.back()} />}
        footer={
          <Footer style={{ borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.bg }}>
            <Button label="Lưu thay đổi" onPress={submit} loading={saveMutation.isPending} />
          </Footer>
        }
      >
        <View style={{ alignItems: 'center', gap: 10, paddingVertical: 4 }}>
          <View style={{ width: 92, height: 92, borderRadius: radius.pill, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            {avatar ? (
              <Image source={{ uri: avatar }} style={{ width: 92, height: 92 }} />
            ) : initials(user.name) ? (
              <Text variant="h2" color={colors.primary700}>{initials(user.name)}</Text>
            ) : (
              <UserRound size={36} color={colors.primary700} />
            )}
          </View>
          <Pressable onPress={pickAvatar} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Camera size={16} color={colors.primary500} />
            <Text variant="bodySMedium" color={colors.primary500}>Đổi ảnh đại diện</Text>
          </Pressable>
          <Text variant="caption" color={colors.textTertiary} center>
            Ảnh xem trước trong phiên; máy chủ chưa hỗ trợ tải ảnh lên.
          </Text>
        </View>

        <Input label="Họ và tên" value={name} onChangeText={setName} placeholder="Nhập họ và tên" autoCapitalize="words" />
        <Input label="Số điện thoại" value={phone} onChangeText={setPhone} placeholder="Nhập số điện thoại" keyboardType="phone-pad" />
        <Input
          label="Email"
          value={user.email}
          editable={false}
          helper="Email chưa hỗ trợ thay đổi trong ứng dụng."
          keyboardType="email-address"
        />
        <Input
          label="Ngày sinh"
          value={birthday}
          onChangeText={setBirthday}
          placeholder="DD/MM/YYYY"
          keyboardType="numbers-and-punctuation"
        />

        <View style={{ gap: 8 }}>
          <Text variant="bodySMedium">Giới tính</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {GENDERS.map((item) => (
              <Chip key={item} label={item} selected={gender === item} onPress={() => setGender(item)} />
            ))}
          </View>
        </View>

        {validationError ? <Text variant="caption" color={colors.error}>{validationError}</Text> : null}
        {saveMutation.isError ? <Text variant="caption" color={colors.error}>{errorMessage(saveMutation.error)}</Text> : null}
      </Screen>
    </KeyboardAvoidingView>
  );
}
