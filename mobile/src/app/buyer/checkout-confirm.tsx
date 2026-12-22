import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Banknote, CheckCircle2, Clock3, CreditCard, MapPin, Tag, WalletCards } from 'lucide-react-native';
import { Button, Card, Footer, Row, Screen, Text, TopAppBar } from '@/components/ui';
import { useCart } from '@/context/cart';
import { useCheckout } from '@/context/checkout';
import type { PaymentMethod } from '@/context/checkout';
import { colors, radius } from '@/theme';
import { money } from '@/utils/format';
import { voucherDiscount } from '@/utils/vouchers';

const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  momo: 'Ví MoMo',
  zalopay: 'ZaloPay',
  visa: 'Thẻ Visa',
  qr: 'Chuyển khoản QR',
  cash: 'Tiền mặt khi nhận',
};

export default function CheckoutConfirm() {
  const { items, count, subtotal } = useCart();
  const { pickupSlot, note } = useLocalSearchParams<{ pickupSlot?: string; note?: string }>();
  const { paymentMethod, savedCard, selectedVoucher, setSelectedVoucher } = useCheckout();
  const store = items[0]?.bag.store;
  const slot = typeof pickupSlot === 'string' ? pickupSlot : '';
  const firstItemSubtotal = items[0] ? items[0].bag.price * items[0].qty : 0;
  const savings = voucherDiscount(selectedVoucher, firstItemSubtotal);
  const total = subtotal - savings;
  const paymentIcon = paymentMethod === 'cash' ? Banknote : paymentMethod === 'visa' ? CreditCard : WalletCards;
  const PaymentIcon = paymentIcon;
  const paymentDetail = paymentMethod === 'cash'
    ? 'Tiền mặt tại cửa hàng'
    : 'Phương thức demo · đơn vẫn được tạo với thanh toán khi nhận';

  const placeOrder = () => {
    router.push({
      pathname: '/buyer/payment-processing',
      params: {
        pickupSlot: slot,
        note: typeof note === 'string' ? note : '',
        total: String(total),
        expiresAt: String(Date.now() + 10 * 60 * 1000),
      },
    });
  };

  return (
    <Screen
      scroll
      contentStyle={{ paddingTop: 8, paddingBottom: 20, gap: 14 }}
      header={<TopAppBar title="Xác nhận đơn hàng" onBack={() => router.back()} />}
      footer={items.length > 0 ? (
        <Footer style={{ borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.bg }}>
          <Row between>
            <Text variant="bodyS" color={colors.textSecondary}>Tổng thanh toán</Text>
            <Text variant="h3" color={colors.primary700}>{money(total)}</Text>
          </Row>
          <Button
            label={`Đặt túi ngay · ${money(total)}`}
            disabled={!slot || (!!selectedVoucher && savings === 0)}
            onPress={placeOrder}
          />
        </Footer>
      ) : undefined}
    >
      {items.length === 0 ? (
        <Card style={{ alignItems: 'center', gap: 10 }}>
          <Text variant="h3" center>Giỏ hàng đang trống</Text>
          <Button label="Quay lại giỏ hàng" size="S" onPress={() => router.replace('/buyer/cart')} />
        </Card>
      ) : (
        <>
          <Card style={{ gap: 10 }}>
            <Row between>
              <Row gap={8} style={{ flex: 1 }}>
                <MapPin size={18} color={colors.primary500} />
                <Text variant="bodySMedium">Nhận tại cửa hàng</Text>
              </Row>
              <Text variant="captionMedium" color={colors.primary700} onPress={() => router.back()}>Sửa</Text>
            </Row>
            <View style={{ gap: 3, paddingLeft: 26 }}>
              <Text variant="bodyS">{store?.name ?? 'Cửa hàng'}</Text>
              <Text variant="caption" color={colors.textSecondary}>{store?.address ?? 'Địa chỉ cửa hàng chưa cập nhật'}</Text>
              <Row gap={6}>
                <Clock3 size={14} color={colors.textSecondary} />
                <Text variant="caption" color={colors.textSecondary}>{slot || 'Chưa chọn khung giờ'}</Text>
              </Row>
            </View>
          </Card>

          <Card style={{ gap: 12 }}>
            <Row between>
              <Text variant="bodySMedium">Sản phẩm ({count})</Text>
              <Text variant="caption" color={colors.textSecondary}>{items.length} đơn riêng</Text>
            </Row>
            {items.map(({ bag, qty }) => (
              <Row key={bag._id} between gap={12}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text variant="bodyS" numberOfLines={2}>{qty} × {bag.title}</Text>
                  <Text variant="caption" color={colors.textSecondary}>{bag.store?.name ?? store?.name}</Text>
                </View>
                <Text variant="bodySMedium">{money(bag.price * qty)}</Text>
              </Row>
            ))}
          </Card>

          <Pressable onPress={() => router.push('/buyer/payment-method')}>
            <Card style={{ gap: 10 }}>
              <Row gap={10}>
                <View style={{ width: 38, height: 38, borderRadius: radius.md, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center' }}>
                  <PaymentIcon size={20} color={colors.primary700} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text variant="bodySMedium">{PAYMENT_LABELS[paymentMethod]}</Text>
                  <Text variant="caption" color={colors.textSecondary}>
                    {paymentMethod === 'visa' && savedCard ? `•••• ${savedCard.last4} · ${savedCard.expiry}` : paymentDetail}
                  </Text>
                </View>
                <CheckCircle2 size={20} color={colors.primary500} />
              </Row>
              {paymentMethod !== 'cash' ? (
                <Text variant="caption" color={colors.warning}>
                  Thanh toán ví/thẻ đang ở chế độ demo; API hiện chỉ tạo đơn tiền mặt khi nhận.
                </Text>
              ) : null}
            </Card>
          </Pressable>

          <Card style={{ gap: 10 }}>
            <Row between>
              <Row gap={8}>
                <Tag size={17} color={colors.primary500} />
                <Text variant="bodySMedium">Voucher</Text>
              </Row>
              <Pressable onPress={() => router.push('/buyer/voucher-select')}>
                <Text variant="captionMedium" color={colors.primary700}>{selectedVoucher ? 'Thay đổi' : 'Chọn voucher'}</Text>
              </Pressable>
            </Row>
            {selectedVoucher ? (
              <View style={{ gap: 4 }}>
                <Row between>
                  <Text variant="bodyS" color={savings > 0 ? colors.primary700 : colors.error}>
                    {selectedVoucher.code} · {savings > 0 ? `Tiết kiệm ${money(savings)}` : 'Không đủ điều kiện cho đơn đầu tiên'}
                  </Text>
                  <Pressable onPress={() => setSelectedVoucher(null)}>
                    <Text variant="caption" color={colors.textSecondary}>Bỏ</Text>
                  </Pressable>
                </Row>
                {items.length > 1 ? (
                  <Text variant="caption" color={colors.textSecondary}>Voucher được áp dụng cho đơn đầu tiên; mỗi đơn chỉ dùng một mã.</Text>
                ) : null}
              </View>
            ) : (
              <Text variant="caption" color={colors.textSecondary}>Chưa áp dụng voucher</Text>
            )}
            <Pressable onPress={() => router.push('/buyer/vouchers')}>
              <Text variant="captionMedium" color={colors.primary700}>Mở ví voucher</Text>
            </Pressable>
          </Card>

          <Card style={{ gap: 10 }}>
            <Text variant="bodySMedium">Chi tiết thanh toán</Text>
            <Row between>
              <Text variant="bodyS" color={colors.textSecondary}>Tạm tính ({count} túi)</Text>
              <Text variant="bodyS">{money(subtotal)}</Text>
            </Row>
            {selectedVoucher ? (
              <Row between>
                <Text variant="bodyS" color={colors.textSecondary}>Voucher · đơn đầu tiên</Text>
                <Text variant="bodyS" color={savings > 0 ? colors.primary700 : colors.error}>
                  {savings > 0 ? `−${money(savings)}` : money(0)}
                </Text>
              </Row>
            ) : null}
            <View style={{ height: 1, backgroundColor: colors.border }} />
            <Row between>
              <Text variant="bodySMedium">Tổng thanh toán khi nhận</Text>
              <Text variant="h3" color={colors.primary700}>{money(total)}</Text>
            </Row>
          </Card>
        </>
      )}
    </Screen>
  );
}
