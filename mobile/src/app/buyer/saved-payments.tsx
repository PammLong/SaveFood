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
import { Check, CreditCard, Plus, Smartphone, Trash2, WalletCards } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { User } from '@/api/types';
import { Button, Card, Footer, Input, Loading, Screen, Text, TopAppBar } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { colors, radius } from '@/theme';
import { useMutation } from '@tanstack/react-query';

type WalletName = 'MoMo' | 'ZaloPay';

export default function SavedPayments() {
  const { user, ready, refresh, setUser } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [addingCard, setAddingCard] = useState(false);
  const [number, setNumber] = useState('');
  const [holder, setHolder] = useState('');
  const [linkedWallets, setLinkedWallets] = useState<WalletName[]>([]);

  const resetForm = () => {
    setModalOpen(false);
    setAddingCard(false);
    setNumber('');
    setHolder('');
  };

  const addCardMutation = useMutation({
    mutationFn: async () => {
      const digits = number.replace(/\D/g, '');
      if (digits.length < 12 || digits.length > 19) throw new Error('Số thẻ cần có từ 12 đến 19 chữ số.');
      if (!holder.trim()) throw new Error('Vui lòng nhập tên chủ thẻ.');
      const brand = digits.startsWith('4') ? 'Visa' : digits.startsWith('5') ? 'Mastercard' : 'Thẻ';
      const { data } = await api.post<{ user: User }>('/users/me/cards', {
        number: digits,
        holder: holder.trim().toUpperCase(),
        brand,
      });
      return data.user;
    },
    onSuccess: (updatedUser) => {
      setUser(updatedUser);
      resetForm();
    },
  });

  const deleteCardMutation = useMutation({
    mutationFn: async (cardId: string) => {
      const { data } = await api.delete<{ user: User }>(`/users/me/cards/${cardId}`);
      return data.user;
    },
    onSuccess: setUser,
  });

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refresh();
    } catch (error) {
      Alert.alert('Không thể tải phương thức thanh toán', errorMessage(error));
    } finally {
      setRefreshing(false);
    }
  };

  const confirmDelete = (cardId: string) => {
    Alert.alert('Xóa thẻ?', 'Thẻ này sẽ bị xóa khỏi tài khoản của bạn.', [
      { text: 'Giữ lại', style: 'cancel' },
      { text: 'Xóa', style: 'destructive', onPress: () => deleteCardMutation.mutate(cardId) },
    ]);
  };

  const toggleWallet = (wallet: WalletName) => {
    setLinkedWallets((current) => current.includes(wallet) ? current.filter((item) => item !== wallet) : [...current, wallet]);
    resetForm();
  };

  if (!ready) return <Loading />;

  return (
    <>
      <Screen
        scroll
        contentStyle={{ paddingTop: 8, paddingBottom: 24, gap: 18 }}
        header={<TopAppBar title="Phương thức thanh toán" onBack={() => router.back()} />}
        footer={
          <Footer style={{ borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.bg }}>
            <Button label="Thêm thẻ hoặc ví" icon={Plus} onPress={() => setModalOpen(true)} />
          </Footer>
        }
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary500} colors={[colors.primary500]} />
        }
      >
        {user ? (
          <>
            <View style={{ gap: 10 }}>
              <Text variant="bodySMedium" color={colors.textSecondary}>Ví đã liên kết</Text>
              <Card style={{ gap: 12 }}>
                {linkedWallets.length ? linkedWallets.map((wallet) => {
                  const Icon = wallet === 'MoMo' ? WalletCards : Smartphone;
                  return (
                    <View key={wallet} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                      <View style={{ width: 42, height: 42, borderRadius: radius.md, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center' }}>
                        <Icon size={20} color={colors.primary700} />
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text variant="bodySMedium">Ví {wallet}</Text>
                        <Text variant="caption" color={colors.textSecondary}>Liên kết mô phỏng trong phiên</Text>
                      </View>
                      <Pressable onPress={() => toggleWallet(wallet)} accessibilityRole="button" accessibilityLabel={`Hủy liên kết ví ${wallet}`}>
                        <Trash2 size={17} color={colors.error} />
                      </Pressable>
                    </View>
                  );
                }) : (
                  <Text variant="bodyS" color={colors.textSecondary}>Chưa có ví điện tử được liên kết.</Text>
                )}
              </Card>
            </View>

            <View style={{ gap: 10 }}>
              <Text variant="bodySMedium" color={colors.textSecondary}>Thẻ đã lưu</Text>
              {user.cards.length ? user.cards.map((card) => (
                <Card key={card._id} style={{ gap: 12 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <View style={{ width: 44, height: 44, borderRadius: radius.md, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center' }}>
                      <CreditCard size={21} color={colors.primary700} />
                    </View>
                    <View style={{ flex: 1, gap: 3 }}>
                      <Text variant="bodySMedium">{card.brand || 'Thẻ'} •••• {card.last4 || '••••'}</Text>
                      <Text variant="caption" color={colors.textSecondary}>{card.holder || 'Chủ thẻ'}</Text>
                    </View>
                    {card.isDefault ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: radius.pill, backgroundColor: colors.primary50, paddingHorizontal: 8, paddingVertical: 5 }}>
                        <Check size={13} color={colors.primary700} />
                        <Text variant="captionMedium" color={colors.primary700}>Mặc định</Text>
                      </View>
                    ) : null}
                    <Pressable accessibilityRole="button" accessibilityLabel="Xóa thẻ" hitSlop={8} onPress={() => confirmDelete(card._id)}>
                      <Trash2 size={17} color={colors.error} />
                    </Pressable>
                  </View>
                </Card>
              )) : (
                <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 22 }}>
                  <CreditCard size={28} color={colors.primary500} />
                  <Text variant="bodySMedium">Chưa có thẻ được lưu</Text>
                  <Text variant="caption" color={colors.textSecondary} center>Thêm thẻ để quản lý phương thức thanh toán của bạn.</Text>
                </Card>
              )}
              {deleteCardMutation.isError ? <Text variant="caption" color={colors.error}>{errorMessage(deleteCardMutation.error)}</Text> : null}
            </View>

            <Card style={{ backgroundColor: colors.infoBg, borderColor: colors.infoBg }}>
              <Text variant="caption" color={colors.textSecondary}>
                Máy chủ chỉ lưu thương hiệu, tên chủ thẻ và 4 số cuối. Ứng dụng không thu thập CVV; số thẻ đầy đủ không được lưu.
              </Text>
            </Card>
          </>
        ) : (
          <Card><Text variant="bodyS">Vui lòng đăng nhập để quản lý phương thức thanh toán.</Text></Card>
        )}
      </Screen>

      <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={resetForm}>
        <KeyboardAvoidingView style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: colors.overlay }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Pressable style={{ flex: 1 }} onPress={resetForm} />
          <View style={{ padding: 20, paddingBottom: 28, gap: 14, backgroundColor: colors.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl }}>
            <Text variant="h3" center>{addingCard ? 'Thêm thẻ đã lưu' : 'Thêm phương thức'}</Text>
            {addingCard ? (
              <>
                <Input
                  label="Số thẻ"
                  value={number}
                  onChangeText={setNumber}
                  placeholder="Nhập số thẻ"
                  keyboardType="number-pad"
                  maxLength={23}
                  autoComplete="cc-number"
                />
                <Input label="Tên chủ thẻ" value={holder} onChangeText={setHolder} placeholder="Tên in trên thẻ" autoCapitalize="characters" />
                <Text variant="caption" color={colors.textSecondary}>Không nhập CVV. Số thẻ chỉ được gửi để máy chủ lấy 4 số cuối rồi loại bỏ.</Text>
                {addCardMutation.isError ? <Text variant="caption" color={colors.error}>{errorMessage(addCardMutation.error)}</Text> : null}
                <Button label="Lưu thẻ" onPress={() => addCardMutation.mutate()} loading={addCardMutation.isPending} />
                <Button label="Quay lại" variant="ghost" size="S" onPress={() => setAddingCard(false)} />
              </>
            ) : (
              <>
                <Pressable onPress={() => setAddingCard(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md }}>
                  <CreditCard size={20} color={colors.primary700} />
                  <Text variant="bodySMedium">Thêm thẻ ngân hàng</Text>
                </Pressable>
                <Pressable onPress={() => toggleWallet('MoMo')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md }}>
                  <WalletCards size={20} color={colors.primary700} />
                  <Text variant="bodySMedium">Liên kết ví MoMo (demo)</Text>
                </Pressable>
                <Pressable onPress={() => toggleWallet('ZaloPay')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md }}>
                  <Smartphone size={20} color={colors.primary700} />
                  <Text variant="bodySMedium">Liên kết ví ZaloPay (demo)</Text>
                </Pressable>
                <Button label="Đóng" variant="ghost" size="S" onPress={resetForm} />
              </>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}
