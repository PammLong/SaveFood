import { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Info, X } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { Store } from '@/api/types';
import { Button, Card, Chip, Footer, Input, Loading, Row, Screen, Text, TopAppBar } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { colors, fonts, radius } from '@/theme';
import { money } from '@/utils/format';

const QUICK_AMOUNTS = [1_000_000, 5_000_000, 10_000_000] as const;

function digitsOnly(value: string) {
  return value.replace(/[^\d]/g, '');
}

function formatNumber(n: number) {
  return Math.round(n).toLocaleString('vi-VN').replace(/,/g, '.');
}

export default function StoreWithdrawScreen() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [digits, setDigits] = useState('5000000');
  const [bankModalOpen, setBankModalOpen] = useState(false);

  const [bankName, setBankName] = useState('Vietcombank');
  const [bankShort, setBankShort] = useState('VCB');
  const [bankLast4, setBankLast4] = useState('6789');
  const [bankHolder, setBankHolder] = useState('TRAN THI NGAN');
  const [hydrated, setHydrated] = useState(false);

  const storeQuery = useQuery({
    queryKey: ['store-profile'],
    queryFn: async () => (await api.get<Store>('/stores/mine')).data,
  });

  useEffect(() => {
    if (hydrated || !storeQuery.data) return;
    const saved = storeQuery.data.settings?.bank as
      | { name?: string; short?: string; last4?: string; holder?: string }
      | undefined;
    if (saved) {
      if (saved.name) setBankName(saved.name);
      if (saved.short) setBankShort(saved.short);
      if (saved.last4) setBankLast4(saved.last4);
      if (saved.holder) setBankHolder(saved.holder);
    } else if (user?.name) {
      setBankHolder(user.name.toUpperCase());
    }
    setHydrated(true);
  }, [hydrated, storeQuery.data, user?.name]);

  const balance = storeQuery.data?.balance ?? 0;
  const amountValue = digits ? Number(digits) : 0;

  const withdrawMutation = useMutation({
    mutationFn: async () => {
      await api.post('/stores/mine/withdrawals', {
        amount: amountValue,
        bank: `${bankName} •••• ${bankLast4} (${bankHolder})`,
      });
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['store-profile'] }),
        queryClient.invalidateQueries({ queryKey: ['store-revenue'] }),
        queryClient.invalidateQueries({ queryKey: ['store-withdrawals'] }),
        queryClient.invalidateQueries({ queryKey: ['store-dashboard'] }),
      ]);
      Alert.alert(
        'Đã gửi yêu cầu rút tiền',
        `Yêu cầu rút ${money(amountValue)} về ${bankName} •••• ${bankLast4} đang được xử lý.`,
        [{ text: 'Xong', onPress: () => router.replace('/store/revenue') }],
      );
    },
    onError: (error) => Alert.alert('Không thể rút tiền', errorMessage(error)),
  });

  const saveBankMutation = useMutation({
    mutationFn: async () =>
      (
        await api.patch<Store>('/stores/mine', {
          settings: {
            ...(storeQuery.data?.settings ?? {}),
            bank: {
              name: bankName.trim(),
              short: bankShort.trim().toUpperCase(),
              last4: bankLast4.trim().slice(-4),
              holder: bankHolder.trim().toUpperCase(),
            },
          },
        })
      ).data,
    onSuccess: async () => {
      setBankModalOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['store-profile'] });
    },
    onError: (error) => Alert.alert('Không thể lưu tài khoản', errorMessage(error)),
  });

  const invalidReason =
    amountValue <= 0
      ? 'Vui lòng nhập số tiền cần rút.'
      : balance > 0 && amountValue > balance
        ? 'Số tiền vượt quá số dư có thể rút.'
        : balance <= 0
          ? 'Số dư khả dụng hiện tại là 0đ.'
          : undefined;

  return (
    <>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Screen
          bg={colors.surface}
          scroll
          header={<TopAppBar title="Rút tiền" />}
          contentStyle={{ paddingTop: 4, paddingBottom: 16, gap: 14 }}
          footer={
            <Footer style={{ backgroundColor: colors.surface, paddingBottom: 12 }}>
              <Button
                label={`Xác nhận rút ${money(amountValue)}`}
                disabled={!!invalidReason || storeQuery.isLoading || storeQuery.isError || !storeQuery.data}
                loading={withdrawMutation.isPending}
                onPress={() => withdrawMutation.mutate()}
              />
            </Footer>
          }
        >
          {storeQuery.isLoading ? <Loading style={{ minHeight: 200 }} /> : null}
          {storeQuery.isError ? (
            <Card style={{ alignItems: 'center', gap: 12, paddingVertical: 24 }}>
              <Text variant="bodyS" color={colors.error} center>
                {errorMessage(storeQuery.error)}
              </Text>
              <Button
                label="Thử lại"
                size="S"
                variant="secondary"
                full={false}
                onPress={() => storeQuery.refetch()}
              />
            </Card>
          ) : null}

          {!storeQuery.isLoading && !storeQuery.isError && storeQuery.data ? (
            <>
              <View
                style={{
                  backgroundColor: colors.primary50,
                  borderRadius: radius.lg,
                  padding: 16,
                  gap: 2,
                }}
              >
                <Text variant="caption" color={colors.primary700}>
                  Số dư có thể rút
                </Text>
                <Text variant="h2" color={colors.primary700}>
                  {money(balance)}
                </Text>
              </View>

              <Text variant="bodySMedium">Số tiền muốn rút</Text>

              <Row
                gap={8}
                style={{
                  borderWidth: 1.5,
                  borderColor: invalidReason && amountValue > 0 ? colors.error : colors.primary500,
                  borderRadius: radius.md,
                  paddingHorizontal: 16,
                  paddingVertical: 14,
                  backgroundColor: colors.surface,
                }}
              >
                <TextInput
                  value={digits ? formatNumber(amountValue) : ''}
                  onChangeText={(value) => setDigits(digitsOnly(value))}
                  keyboardType="number-pad"
                  placeholder="0"
                  placeholderTextColor={colors.textTertiary}
                  style={{
                    flex: 1,
                    fontFamily: fonts.bold,
                    fontSize: 28,
                    lineHeight: 36,
                    color: colors.text,
                    paddingVertical: 0,
                  }}
                />
                <Text variant="bodyMedium" color={colors.textSecondary}>
                  VNĐ
                </Text>
              </Row>

              {invalidReason ? (
                <Text variant="caption" color={colors.error}>
                  {invalidReason}
                </Text>
              ) : null}

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                {QUICK_AMOUNTS.map((preset) => (
                  <Chip
                    key={preset}
                    label={formatNumber(preset)}
                    selected={amountValue === preset}
                    style={{ paddingHorizontal: 14, height: 36 }}
                    onPress={() => setDigits(String(preset))}
                  />
                ))}
                {balance > 0 ? (
                  <Chip
                    label="Tất cả"
                    selected={amountValue === Math.floor(balance)}
                    style={{ paddingHorizontal: 14, height: 36 }}
                    onPress={() => setDigits(String(Math.floor(balance)))}
                  />
                ) : null}
              </ScrollView>

              <Text variant="bodySMedium">Tài khoản nhận</Text>

              <Card
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  padding: 13,
                }}
              >
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 10,
                    backgroundColor: colors.primary700,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text variant="captionMedium" color={colors.onPrimary}>
                    {bankShort}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="bodySMedium">
                    {bankName} •••• {bankLast4}
                  </Text>
                  <Text variant="caption" color={colors.textSecondary}>
                    {bankHolder}
                  </Text>
                </View>
                <Pressable onPress={() => setBankModalOpen(true)} hitSlop={8}>
                  <Text variant="bodySMedium" color={colors.primary500}>
                    Đổi
                  </Text>
                </Pressable>
              </Card>

              <Row gap={8}>
                <Info size={18} color={colors.textSecondary} strokeWidth={2} />
                <Text variant="caption" color={colors.textSecondary} style={{ flex: 1 }}>
                  Miễn phí · Tiền về trong 1–2 giờ làm việc
                </Text>
              </Row>
            </>
          ) : null}
        </Screen>
      </KeyboardAvoidingView>

      <Modal visible={bankModalOpen} transparent animationType="fade" onRequestClose={() => setBankModalOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1, justifyContent: 'center', padding: 20, backgroundColor: colors.overlay }}
        >
          <Card style={{ gap: 12 }}>
            <Row between>
              <Text variant="h3">Đổi tài khoản nhận tiền</Text>
              <Pressable onPress={() => setBankModalOpen(false)} hitSlop={8}>
                <X size={22} color={colors.text} />
              </Pressable>
            </Row>
            <Input label="Ngân hàng" value={bankName} onChangeText={setBankName} placeholder="Vietcombank" />
            <Row gap={10}>
              <Input label="Mã viết tắt" value={bankShort} onChangeText={setBankShort} placeholder="VCB" maxLength={5} containerStyle={{ flex: 1 }} />
              <Input label="4 số cuối" value={bankLast4} onChangeText={(v) => setBankLast4(digitsOnly(v).slice(0, 4))} placeholder="6789" keyboardType="number-pad" maxLength={4} containerStyle={{ flex: 1 }} />
            </Row>
            <Input label="Chủ tài khoản" value={bankHolder} onChangeText={setBankHolder} placeholder="TRAN THI NGAN" autoCapitalize="characters" />
            <Button
              label="Lưu tài khoản"
              loading={saveBankMutation.isPending}
              disabled={!bankName.trim() || !bankLast4.trim() || !bankHolder.trim()}
              onPress={() => saveBankMutation.mutate()}
            />
          </Card>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

