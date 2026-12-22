import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, errorMessage } from '@/api/client';
import type { StoreRevenue, StoreWithdrawal } from '@/api/types';
import { Button, Card, Chip, Input, Loading, Row, Screen, Text } from '@/components/ui';
import { colors, radius } from '@/theme';
import { dateVN, money } from '@/utils/format';

const RANGE_OPTIONS = [7, 30, 90] as const;

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <Card style={{ flex: 1, gap: 4 }}>
      <Text variant="caption" color={colors.textSecondary}>{label}</Text>
      <Text variant="h3" color={colors.primary700}>{value}</Text>
    </Card>
  );
}

function WithdrawalCard({ withdrawal }: { withdrawal: StoreWithdrawal }) {
  const completed = withdrawal.status === 'completed';
  const rejected = withdrawal.status === 'rejected';
  const statusColor = completed ? colors.success : rejected ? colors.error : colors.warning;
  const statusLabel = completed ? 'Hoàn tất' : rejected ? 'Từ chối' : 'Đang xử lý';
  return (
    <Card style={{ gap: 8 }}>
      <Row between>
        <Text variant="bodySMedium">{money(withdrawal.amount)}</Text>
        <Text variant="captionMedium" color={statusColor}>{statusLabel}</Text>
      </Row>
      {withdrawal.bank ? <Text variant="caption" color={colors.textSecondary}>{withdrawal.bank}</Text> : null}
      <Text variant="caption" color={colors.textSecondary}>{dateVN(withdrawal.createdAt)}</Text>
    </Card>
  );
}

export default function StoreRevenue() {
  const [days, setDays] = useState<number>(7);
  const [withdrawalOpen, setWithdrawalOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [bank, setBank] = useState('');
  const [amountError, setAmountError] = useState<string>();
  const [bankError, setBankError] = useState<string>();
  const queryClient = useQueryClient();

  const revenueQuery = useQuery({
    queryKey: ['store-revenue', days],
    queryFn: async () => (await api.get<StoreRevenue>('/stores/mine/revenue', { params: { days } })).data,
  });
  const withdrawalsQuery = useQuery({
    queryKey: ['store-withdrawals'],
    queryFn: async () => (await api.get<StoreWithdrawal[]>('/stores/mine/withdrawals')).data,
  });
  const withdrawalMutation = useMutation({
    mutationFn: async (request: { amount: number; bank: string }) => {
      await api.post('/stores/mine/withdrawals', request);
    },
    onSuccess: async () => {
      setWithdrawalOpen(false);
      setAmount('');
      setBank('');
      setAmountError(undefined);
      setBankError(undefined);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['store-withdrawals'] }),
        queryClient.invalidateQueries({ queryKey: ['store-revenue'] }),
        queryClient.invalidateQueries({ queryKey: ['store-dashboard'] }),
      ]);
      Alert.alert('Đã gửi yêu cầu', 'Yêu cầu rút tiền của bạn đã được ghi nhận.');
    },
    onError: (error) => Alert.alert('Không thể rút tiền', errorMessage(error)),
  });

  const balance = revenueQuery.data?.balance ?? 0;
  const amountValue = Number(amount);
  const refreshing = revenueQuery.isRefetching || withdrawalsQuery.isRefetching;
  const refresh = () => Promise.all([revenueQuery.refetch(), withdrawalsQuery.refetch()]);

  const submitWithdrawal = () => {
    let valid = true;
    if (!Number.isFinite(amountValue) || amountValue <= 0) {
      setAmountError('Số tiền phải lớn hơn 0.');
      valid = false;
    } else if (amountValue > balance) {
      setAmountError('Số tiền vượt quá số dư hiện có.');
      valid = false;
    } else {
      setAmountError(undefined);
    }
    if (!bank.trim()) {
      setBankError('Vui lòng nhập thông tin tài khoản nhận tiền.');
      valid = false;
    } else {
      setBankError(undefined);
    }
    if (valid) withdrawalMutation.mutate({ amount: amountValue, bank: bank.trim() });
  };

  const chartDays = revenueQuery.data?.days ?? [];
  const maxRevenue = Math.max(...chartDays.map((day) => day.revenue), 1);

  return (
    <>
      <Screen
        scroll
        contentStyle={{ paddingTop: 16, paddingBottom: 24, gap: 16 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={colors.primary500}
            colors={[colors.primary500]}
          />
        }
      >
        <View style={{ gap: 4 }}>
          <Text variant="h1">Doanh thu</Text>
          <Text variant="bodyS" color={colors.textSecondary}>Theo dõi kết quả kinh doanh và số dư cửa hàng.</Text>
        </View>

        <Row gap={8}>
          {RANGE_OPTIONS.map((range) => (
            <Chip
              key={range}
              label={`${range} ngày`}
              selected={days === range}
              onPress={() => setDays(range)}
            />
          ))}
        </Row>

        {revenueQuery.isLoading || withdrawalsQuery.isLoading ? <Loading style={{ minHeight: 180 }} /> : null}
        {revenueQuery.isError ? (
          <Card style={{ alignItems: 'center', gap: 12 }}>
            <Text color={colors.error} center>{errorMessage(revenueQuery.error)}</Text>
            <Button label="Thử lại" size="S" variant="secondary" onPress={() => revenueQuery.refetch()} />
          </Card>
        ) : null}

        {revenueQuery.data ? (
          <>
            <Row gap={12}>
              <SummaryCard label="Doanh thu" value={money(revenueQuery.data.total)} />
              <SummaryCard label="Đơn hoàn tất" value={`${revenueQuery.data.orders}`} />
            </Row>
            <Row gap={12}>
              <SummaryCard label="Túi đã bán" value={`${revenueQuery.data.bags}`} />
              <SummaryCard label="Tỷ lệ hủy" value={`${Math.round(revenueQuery.data.cancelRate * 100)}%`} />
            </Row>

            <Card style={{ gap: 12 }}>
              <Row between>
                <View style={{ gap: 4 }}>
                  <Text variant="caption" color={colors.textSecondary}>Số dư khả dụng</Text>
                  <Text variant="h2" color={colors.primary700}>{money(balance)}</Text>
                </View>
                <Button
                  label="Rút tiền"
                  size="S"
                  disabled={balance <= 0}
                  onPress={() => setWithdrawalOpen(true)}
                />
              </Row>
            </Card>

            <Card style={{ gap: 12 }}>
              <Text variant="h3">Doanh thu từng ngày</Text>
              {chartDays.length === 0 ? (
                <Text variant="bodyS" color={colors.textSecondary}>Chưa có dữ liệu trong khoảng thời gian này.</Text>
              ) : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingVertical: 8 }}>
                    {chartDays.map((day) => (
                      <View key={day.date} style={{ width: 42, alignItems: 'center', gap: 6 }}>
                        <Text variant="caption" color={colors.textSecondary}>{money(day.revenue)}</Text>
                        <View
                          style={{
                            width: 22,
                            height: Math.max(4, (day.revenue / maxRevenue) * 96),
                            borderRadius: radius.sm,
                            backgroundColor: colors.primary500,
                          }}
                        />
                        <Text variant="caption" color={colors.textSecondary}>{dateVN(day.date).slice(0, 5)}</Text>
                        <Text variant="caption" color={colors.textTertiary}>{day.orders} đơn</Text>
                      </View>
                    ))}
                  </View>
                </ScrollView>
              )}
            </Card>

            <View style={{ gap: 12 }}>
              <Text variant="h3">Túi bán chạy</Text>
              {revenueQuery.data.topBags.length === 0 ? (
                <Card style={{ alignItems: 'center', paddingVertical: 20 }}>
                  <Text variant="bodyS" color={colors.textSecondary}>Chưa có túi nào được bán trong khoảng này.</Text>
                </Card>
              ) : revenueQuery.data.topBags.map((bag, index) => (
                <Card key={`${bag.title}-${index}`} style={{ gap: 8 }}>
                  <Row between>
                    <Text variant="bodySMedium" style={{ flex: 1 }}>{bag.title}</Text>
                    <Text variant="captionMedium" color={colors.primary700}>{bag.qty} túi</Text>
                  </Row>
                  <Text variant="bodyS" color={colors.textSecondary}>{money(bag.revenue)} doanh thu</Text>
                </Card>
              ))}
            </View>
          </>
        ) : null}

        {withdrawalsQuery.isError ? (
          <Card style={{ gap: 10 }}>
            <Text variant="bodySMedium">Không tải được lịch sử rút tiền</Text>
            <Text variant="caption" color={colors.error}>{errorMessage(withdrawalsQuery.error)}</Text>
            <Button label="Thử lại" size="S" variant="secondary" onPress={() => withdrawalsQuery.refetch()} />
          </Card>
        ) : null}
        {withdrawalsQuery.data ? (
          <View style={{ gap: 12 }}>
            <Text variant="h3">Lịch sử rút tiền</Text>
            {withdrawalsQuery.data.length === 0 ? (
              <Card style={{ alignItems: 'center', paddingVertical: 20 }}>
                <Text variant="bodyS" color={colors.textSecondary}>Bạn chưa có yêu cầu rút tiền nào.</Text>
              </Card>
            ) : withdrawalsQuery.data.map((withdrawal) => (
              <WithdrawalCard key={withdrawal._id} withdrawal={withdrawal} />
            ))}
          </View>
        ) : null}
      </Screen>

      <Modal visible={withdrawalOpen} transparent animationType="fade" onRequestClose={() => setWithdrawalOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1, justifyContent: 'center', padding: 20, backgroundColor: colors.overlay }}
        >
          <Card style={{ gap: 16 }}>
            <View style={{ gap: 4 }}>
              <Text variant="h3">Yêu cầu rút tiền</Text>
              <Text variant="bodyS" color={colors.textSecondary}>Số dư hiện có: {money(balance)}</Text>
            </View>
            <Input
              label="Số tiền cần rút"
              value={amount}
              onChangeText={(value) => {
                setAmount(value.replace(/[^\d]/g, ''));
                setAmountError(undefined);
              }}
              keyboardType="number-pad"
              placeholder="Nhập số tiền"
              error={amountError}
            />
            <Input
              label="Ngân hàng / tài khoản nhận"
              value={bank}
              onChangeText={(value) => {
                setBank(value);
                setBankError(undefined);
              }}
              placeholder="Ví dụ: Vietcombank •••• 1234"
              error={bankError}
            />
            <Button
              label="Gửi yêu cầu"
              loading={withdrawalMutation.isPending}
              onPress={submitWithdrawal}
            />
            <Pressable
              disabled={withdrawalMutation.isPending}
              onPress={() => setWithdrawalOpen(false)}
              style={{ alignItems: 'center', paddingVertical: 4 }}
            >
              <Text variant="bodySMedium" color={colors.textSecondary}>Để sau</Text>
            </Pressable>
          </Card>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}
