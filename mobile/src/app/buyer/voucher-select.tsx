import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { Voucher } from '@/api/types';
import { Button, Card, Radio, Row, Text } from '@/components/ui';
import { useCart } from '@/context/cart';
import { useCheckout } from '@/context/checkout';
import { colors } from '@/theme';
import { money } from '@/utils/format';
import { voucherDiscount } from '@/utils/vouchers';

export default function VoucherSelect() {
  const { items } = useCart();
  const { selectedVoucher, setSelectedVoucher, usedVouchers } = useCheckout();
  const usedIds = new Set(usedVouchers.map((voucher) => voucher._id));
  const firstSubtotal = items[0] ? items[0].bag.price * items[0].qty : 0;
  const vouchersQuery = useQuery({
    queryKey: ['buyer-vouchers'],
    queryFn: async () => (await api.get<Voucher[]>('/orders/vouchers')).data,
  });
  const available = (vouchersQuery.data ?? []).filter((voucher) => (
    !usedIds.has(voucher._id) && voucherDiscount(voucher, firstSubtotal) > 0
  ));
  const savings = voucherDiscount(selectedVoucher, firstSubtotal);

  return (
    <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: colors.overlay }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Đóng chọn voucher"
        onPress={() => router.back()}
        style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
      />
      <View style={{ maxHeight: '84%', borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: colors.bg, paddingTop: 10, paddingHorizontal: 20 }}>
        <View style={{ width: 40, height: 4, borderRadius: 2, alignSelf: 'center', backgroundColor: colors.border, marginBottom: 14 }} />
        <Row between style={{ marginBottom: 6 }}>
          <Text variant="h2">Chọn voucher</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Đóng" onPress={() => router.back()} hitSlop={8}>
            <X size={22} color={colors.textSecondary} />
          </Pressable>
        </Row>
        <Text variant="caption" color={colors.textSecondary} style={{ marginBottom: 12 }}>
          Chọn một mã cho đơn đầu tiên. Tiết kiệm {money(savings)}.
        </Text>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingBottom: 16 }}>
          <Card onPress={() => setSelectedVoucher(null)} style={{ padding: 12 }}>
            <Row between>
              <Text variant="bodySMedium">Không dùng voucher</Text>
              <Radio checked={!selectedVoucher} />
            </Row>
          </Card>
          {vouchersQuery.isLoading ? (
            <Card style={{ alignItems: 'center' }}>
              <Text variant="bodyS" color={colors.textSecondary}>Đang tải voucher…</Text>
            </Card>
          ) : null}
          {vouchersQuery.isError ? (
            <Card style={{ alignItems: 'center', gap: 8 }}>
              <Text variant="caption" color={colors.error} center>{errorMessage(vouchersQuery.error)}</Text>
              <Button label="Thử lại" size="S" variant="secondary" onPress={() => vouchersQuery.refetch()} />
            </Card>
          ) : null}
          {available.map((voucher) => {
            const selected = selectedVoucher?._id === voucher._id;
            const discount = voucherDiscount(voucher, firstSubtotal);
            return (
              <Card key={voucher._id} onPress={() => setSelectedVoucher(selected ? null : voucher)} style={{ padding: 12, borderColor: selected ? colors.primary500 : colors.border, backgroundColor: selected ? colors.primary50 : colors.surface }}>
                <Row between gap={12}>
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text variant="bodySMedium">{voucher.title ?? voucher.code}</Text>
                    <Text variant="caption" color={colors.textSecondary}>{voucher.code} · Tiết kiệm {money(discount)}</Text>
                    {voucher.minOrder ? <Text variant="caption" color={colors.textSecondary}>Đơn tối thiểu {money(voucher.minOrder)}</Text> : null}
                  </View>
                  <Radio checked={selected} />
                </Row>
              </Card>
            );
          })}
          {vouchersQuery.data && available.length === 0 ? (
            <Card style={{ alignItems: 'center', gap: 6 }}>
              <Text variant="bodySMedium" center>Chưa có voucher áp dụng được</Text>
              <Pressable onPress={() => router.push('/buyer/vouchers')}>
                <Text variant="captionMedium" color={colors.primary700}>Mở ví voucher</Text>
              </Pressable>
            </Card>
          ) : null}
          <Pressable onPress={() => router.push('/buyer/vouchers')} style={{ alignSelf: 'center', paddingVertical: 8 }}>
            <Text variant="captionMedium" color={colors.primary700}>Đến ví voucher</Text>
          </Pressable>
        </ScrollView>

        <View style={{ paddingVertical: 12, paddingBottom: 24 }}>
          <Button label={`Áp dụng voucher · Tiết kiệm ${money(savings)}`} onPress={() => router.back()} />
        </View>
      </View>
    </View>
  );
}
