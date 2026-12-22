import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, errorMessage } from '@/api/client';
import type { Voucher } from '@/api/types';
import { Button, Card, Chip, Input, Loading, Row, Screen, Text, TopAppBar } from '@/components/ui';
import { useCart } from '@/context/cart';
import { useCheckout } from '@/context/checkout';
import { colors } from '@/theme';
import { dateVN, money } from '@/utils/format';
import { voucherDiscount, voucherIsExpired } from '@/utils/vouchers';

type VoucherTab = 'available' | 'used';

function DiscountLabel({ voucher }: { voucher: Voucher }) {
  const label = voucher.percent
    ? `${voucher.percent}%`
    : voucher.discount
      ? voucher.discount >= 1000 && voucher.discount % 1000 === 0
        ? `${voucher.discount / 1000}K`
        : money(voucher.discount)
      : 'ƯU ĐÃI';
  return (
    <View style={{ width: 72, alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: colors.primary500 }}>
      <Text variant="captionMedium" color={colors.onPrimary}>GIẢM</Text>
      <Text variant="h3" color={colors.onPrimary}>{label}</Text>
    </View>
  );
}

export default function Vouchers() {
  const [tab, setTab] = useState<VoucherTab>('available');
  const [code, setCode] = useState('');
  const [feedback, setFeedback] = useState('');
  const queryClient = useQueryClient();
  const { items } = useCart();
  const { selectedVoucher, setSelectedVoucher, usedVouchers } = useCheckout();
  const firstSubtotal = items[0] ? items[0].bag.price * items[0].qty : 0;
  const usedIds = useMemo(() => new Set(usedVouchers.map((voucher) => voucher._id)), [usedVouchers]);
  const vouchersQuery = useQuery({
    queryKey: ['buyer-vouchers'],
    queryFn: async () => (await api.get<Voucher[]>('/orders/vouchers')).data,
  });
  const availableVouchers = (vouchersQuery.data ?? []).filter((voucher) => !usedIds.has(voucher._id));
  const claimMutation = useMutation({
    mutationFn: async (voucherCode: string) => (await api.post<Voucher>('/orders/vouchers/claim', { code: voucherCode })).data,
    onSuccess: async (voucher) => {
      setFeedback(`Đã lưu voucher ${voucher.code}.`);
      setCode('');
      await queryClient.invalidateQueries({ queryKey: ['buyer-vouchers'] });
    },
    onError: (error) => setFeedback(errorMessage(error)),
  });

  const visibleVouchers = tab === 'available' ? availableVouchers : usedVouchers;
  const useVoucher = (voucher: Voucher) => {
    if (voucherDiscount(voucher, firstSubtotal) <= 0) return;
    setSelectedVoucher(voucher);
    if (router.canGoBack()) router.back();
    else router.replace('/buyer/cart');
  };

  return (
    <Screen
      scroll
      contentStyle={{ paddingTop: 8, paddingBottom: 24, gap: 16 }}
      header={<TopAppBar title="Voucher của tôi" onBack={() => router.back()} />}
    >
      <View style={{ gap: 8 }}>
        <Text variant="bodySMedium">Mã voucher</Text>
        <Row gap={8}>
          <Input
            value={code}
            onChangeText={setCode}
            placeholder="Nhập mã voucher"
            autoCapitalize="characters"
            containerStyle={{ flex: 1 }}
          />
          <Button
            label="Áp dụng"
            size="S"
            full={false}
            disabled={!code.trim() || claimMutation.isPending}
            loading={claimMutation.isPending}
            onPress={() => {
              setFeedback('');
              claimMutation.mutate(code.trim());
            }}
          />
        </Row>
        {feedback ? <Text variant="caption" color={claimMutation.isError ? colors.error : colors.primary700}>{feedback}</Text> : null}
      </View>

      <Row gap={8}>
        <Chip label={`Có thể dùng (${availableVouchers.length})`} selected={tab === 'available'} onPress={() => setTab('available')} />
        <Chip label={`Đã dùng (${usedVouchers.length})`} selected={tab === 'used'} onPress={() => setTab('used')} />
      </Row>

      {tab === 'used' ? (
        <Card style={{ backgroundColor: colors.infoBg, borderColor: colors.infoBg }}>
          <Text variant="caption" color={colors.textSecondary}>
            Lịch sử đã dùng được lưu trong phiên demo này; server hiện chỉ cung cấp danh sách voucher còn dùng được.
          </Text>
        </Card>
      ) : null}

      {tab === 'available' && vouchersQuery.isLoading ? <Loading style={{ minHeight: 140 }} /> : null}
      {tab === 'available' && vouchersQuery.isError ? (
        <Card style={{ alignItems: 'center', gap: 10 }}>
          <Text variant="bodyS" color={colors.error} center>{errorMessage(vouchersQuery.error)}</Text>
          <Button label="Thử lại" size="S" variant="secondary" onPress={() => vouchersQuery.refetch()} />
        </Card>
      ) : null}
      {visibleVouchers.length === 0 && !vouchersQuery.isLoading ? (
        <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 28 }}>
          <Text variant="h3">{tab === 'available' ? 'Chưa có voucher khả dụng' : 'Chưa dùng voucher nào'}</Text>
          <Text variant="bodyS" color={colors.textSecondary} center>
            {tab === 'available' ? 'Nhập mã voucher hoặc quay lại sau nhé.' : 'Voucher được áp dụng thành công sẽ xuất hiện ở đây.'}
          </Text>
        </Card>
      ) : null}

      {visibleVouchers.map((voucher) => {
        const discount = voucherDiscount(voucher, firstSubtotal);
        const expired = voucherIsExpired(voucher);
        const eligible = firstSubtotal > 0 && discount > 0;
        const details = [
          voucher.minOrder ? `Đơn tối thiểu ${money(voucher.minOrder)}` : null,
          voucher.expiresAt ? `HSD ${dateVN(voucher.expiresAt)}` : null,
        ].filter(Boolean).join(' · ');
        return (
          <Card key={voucher._id} style={{ padding: 0, overflow: 'hidden', borderColor: selectedVoucher?._id === voucher._id ? colors.primary500 : colors.primary50 }}>
            <Row gap={0} style={{ alignItems: 'stretch' }}>
              <DiscountLabel voucher={voucher} />
              <View style={{ flex: 1, gap: 4, padding: 12 }}>
                <Row between gap={6}>
                  <Text variant="bodySMedium" numberOfLines={2} style={{ flex: 1 }}>{voucher.title ?? voucher.code}</Text>
                  {selectedVoucher?._id === voucher._id ? <Text variant="captionMedium" color={colors.primary700}>Đã chọn ✓</Text> : null}
                </Row>
                <Text variant="captionMedium" color={colors.primary700}>{voucher.code}</Text>
                <Text variant="caption" color={colors.textSecondary}>{details || 'Áp dụng cho đơn hàng phù hợp'}</Text>
                {tab === 'available' ? (
                  <Pressable
                    accessibilityRole="button"
                    disabled={!eligible}
                    onPress={() => useVoucher(voucher)}
                    style={{ alignSelf: 'flex-end', paddingVertical: 3, opacity: eligible ? 1 : 0.55 }}
                  >
                    <Text variant="captionMedium" color={eligible ? colors.primary700 : colors.textTertiary}>
                      {expired ? 'Đã hết hạn' : eligible ? 'Dùng ngay' : firstSubtotal === 0 ? 'Thêm túi trước' : `Tối thiểu ${money(voucher.minOrder ?? 0)}`}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </Row>
          </Card>
        );
      })}
    </Screen>
  );
}
