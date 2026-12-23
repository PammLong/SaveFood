import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { BriefcaseBusiness, Check, Home, MapPin, Pencil, Plus, Trash2 } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { Address, User } from '@/api/types';
import { Button, Card, Checkbox, Footer, Input, Loading, Screen, Text, TopAppBar } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { colors, radius, shadow } from '@/theme';
import { useMutation } from '@tanstack/react-query';

function AddressIcon({ label }: { label?: string }) {
  const normalized = label?.toLowerCase() ?? '';
  const Icon = normalized.includes('công ty') || normalized.includes('văn phòng') ? BriefcaseBusiness : normalized.includes('nhà') ? Home : MapPin;
  return (
    <View style={{ width: 42, height: 42, borderRadius: radius.md, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={20} color={colors.primary700} />
    </View>
  );
}

export default function SavedAddresses() {
  const { user, ready, refresh, setUser } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Address | null>(null);
  const [label, setLabel] = useState('');
  const [detail, setDetail] = useState('');
  const [isDefault, setIsDefault] = useState(false);

  const closeForm = () => {
    setModalOpen(false);
    setEditing(null);
    setLabel('');
    setDetail('');
    setIsDefault(false);
  };

  const openNew = () => {
    setEditing(null);
    setLabel('Nhà');
    setDetail('');
    setIsDefault(!user?.addresses.length);
    setModalOpen(true);
  };

  const openEdit = (address: Address) => {
    setEditing(address);
    setLabel(address.label ?? '');
    setDetail(address.detail ?? '');
    setIsDefault(!!address.isDefault);
    setModalOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!detail.trim()) throw new Error('Vui lòng nhập địa chỉ chi tiết.');
      const payload = { label: label.trim(), detail: detail.trim(), isDefault };
      const { data } = editing
        ? await api.patch<{ user: User }>(`/users/me/addresses/${editing._id}`, payload)
        : await api.post<{ user: User }>('/users/me/addresses', payload);
      return data.user;
    },
    onSuccess: (updatedUser) => {
      setUser(updatedUser);
      closeForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (addressId: string) => {
      const { data } = await api.delete<{ user: User }>(`/users/me/addresses/${addressId}`);
      return data.user;
    },
    onSuccess: (updatedUser) => {
      setUser(updatedUser);
      if (editing && !updatedUser.addresses.some((address) => address._id === editing._id)) closeForm();
    },
  });

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refresh();
    } catch (error) {
      Alert.alert('Không thể tải địa chỉ', errorMessage(error));
    } finally {
      setRefreshing(false);
    }
  };

  const confirmDelete = (address: Address) => {
    Alert.alert('Xóa địa chỉ?', 'Địa chỉ này sẽ bị xóa khỏi tài khoản của bạn.', [
      { text: 'Giữ lại', style: 'cancel' },
      { text: 'Xóa', style: 'destructive', onPress: () => deleteMutation.mutate(address._id) },
    ]);
  };

  if (!ready) return <Loading />;

  return (
    <>
      <Screen
        scroll
        contentStyle={{ paddingTop: 8, paddingBottom: 24, gap: 14 }}
        header={<TopAppBar title="Địa chỉ đã lưu" onBack={() => router.back()} />}
        footer={
          <Footer style={{ borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.bg }}>
            <Button label="Thêm địa chỉ mới" icon={Plus} onPress={openNew} />
          </Footer>
        }
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary500} colors={[colors.primary500]} />
        }
      >
        {user ? (
          <>
            <Text variant="bodyS" color={colors.textSecondary}>Chọn địa chỉ để nhận đơn hàng nhanh hơn.</Text>
            {user.addresses.length ? user.addresses.map((address) => (
              <Card key={address._id} style={{ gap: 12, borderColor: address.isDefault ? colors.primary500 : colors.border }}>
                <Pressable onPress={() => openEdit(address)} style={({ pressed }) => [{ opacity: pressed ? 0.75 : 1 }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
                    <AddressIcon label={address.label} />
                    <View style={{ flex: 1, gap: 5 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <Text variant="bodySMedium">{address.label || 'Địa chỉ'}</Text>
                        {address.isDefault ? (
                          <View style={{ borderRadius: radius.pill, backgroundColor: colors.primary50, paddingHorizontal: 8, paddingVertical: 3 }}>
                            <Text variant="captionMedium" color={colors.primary700}>Mặc định</Text>
                          </View>
                        ) : null}
                      </View>
                      <Text variant="bodyS" color={colors.textSecondary}>{address.detail}</Text>
                    </View>
                    <Pencil size={17} color={colors.primary500} />
                  </View>
                </Pressable>
                <View style={{ height: 1, backgroundColor: colors.border }} />
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Pressable onPress={() => openEdit(address)} style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                    <Check size={16} color={address.isDefault ? colors.primary500 : colors.textTertiary} />
                    <Text variant="caption" color={colors.textSecondary}>{address.isDefault ? 'Địa chỉ mặc định' : 'Chỉnh sửa địa chỉ'}</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel="Xóa địa chỉ" hitSlop={8} onPress={() => confirmDelete(address)}>
                    <Trash2 size={17} color={colors.error} />
                  </Pressable>
                </View>
              </Card>
            )) : (
              <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 26 }}>
                <MapPin size={28} color={colors.primary500} />
                <Text variant="bodySMedium">Chưa có địa chỉ nào</Text>
                <Text variant="caption" color={colors.textSecondary} center>Thêm địa chỉ nhận hàng để đặt túi thuận tiện hơn.</Text>
              </Card>
            )}
            {deleteMutation.isError ? <Text variant="caption" color={colors.error}>{errorMessage(deleteMutation.error)}</Text> : null}
          </>
        ) : (
          <Card><Text variant="bodyS">Vui lòng đăng nhập để quản lý địa chỉ.</Text></Card>
        )}
      </Screen>

      <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={closeForm}>
        <KeyboardAvoidingView style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: colors.overlay }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Pressable style={{ flex: 1 }} onPress={closeForm} />
          <View style={{ padding: 20, paddingBottom: 28, gap: 16, backgroundColor: colors.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, ...shadow.card }}>
            <View style={{ alignItems: 'center', gap: 10 }}>
              <View style={{ width: 40, height: 4, borderRadius: radius.pill, backgroundColor: colors.border }} />
              <Text variant="h3">{editing ? 'Chỉnh sửa địa chỉ' : 'Thêm địa chỉ mới'}</Text>
            </View>
            <Input label="Tên địa chỉ" value={label} onChangeText={setLabel} placeholder="Nhà, Công ty..." />
            <Input label="Địa chỉ chi tiết" value={detail} onChangeText={setDetail} placeholder="Số nhà, đường, phường/xã..." multiline />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Checkbox checked={isDefault} onPress={() => setIsDefault((value) => !value)} />
              <Text variant="bodyS">Đặt làm địa chỉ mặc định</Text>
            </View>
            {saveMutation.isError ? <Text variant="caption" color={colors.error}>{errorMessage(saveMutation.error)}</Text> : null}
            <Button label={editing ? 'Lưu địa chỉ' : 'Thêm địa chỉ'} onPress={() => saveMutation.mutate()} loading={saveMutation.isPending} />
            {editing ? <Button label="Xóa địa chỉ" variant="danger" icon={Trash2} onPress={() => confirmDelete(editing)} /> : null}
            <Button label="Đóng" variant="ghost" size="S" onPress={closeForm} />
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}
