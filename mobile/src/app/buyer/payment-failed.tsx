import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { CircleX } from 'lucide-react-native';
import { Button, Card, Screen, Text, TopAppBar } from '@/components/ui';
import { useCart } from '@/context/cart';
import { useCheckout } from '@/context/checkout';
import { colors, radius } from '@/theme';
import { money } from '@/utils/format';

function formatCountdown(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
}

export default function PaymentFailed() {
  const params = useLocalSearchParams<{
    pickupSlot?: string;
    note?: string;
    total?: string;
    expiresAt?: string;
    errorCode?: string;
    errorMessage?: string;
  }>();
  const { items } = useCart();
  const { paymentMethod } = useCheckout();
  const [expiresAt] = useState(() => {
    const parsed = Number(params.expiresAt);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : Date.now() + 10 * 60 * 1000;
  });
  const [now, setNow] = useState(Date.now());
  const secondsLeft = Math.max(0, Math.ceil((expiresAt - now) / 1000));
  const expired = secondsLeft === 0;
  const errorCode = typeof params.errorCode === 'string' ? params.errorCode : 'ORDER_FAILED';
  const errorMessage = typeof params.errorMessage === 'string' ? params.errorMessage : 'Không thể tạo đơn hàng. Vui lòng thử lại.';
  const pickupSlot = typeof params.pickupSlot === 'string' ? params.pickupSlot : '';
  const note = typeof params.note === 'string' ? params.note : '';
  const total = Number(params.total);
  const paymentLabel = paymentMethod === 'momo'
    ? 'Ví MoMo (demo)'
    : paymentMethod === 'zalopay'
      ? 'ZaloPay (demo)'
      : paymentMethod === 'visa'
        ? 'Thẻ Visa (demo)'
        : paymentMethod === 'qr'
          ? 'Chuyển khoản QR (demo)'
          : 'Tiền mặt khi nhận';

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const retry = () => {
    router.replace({
      pathname: '/buyer/payment-processing',
      params: { pickupSlot, note, total: typeof params.total === 'string' ? params.total : '', expiresAt: String(expiresAt) },
    });
  };

  return (
    <Screen
      scroll
      contentStyle={{ flex: 1, justifyContent: 'center', paddingTop: 16, paddingBottom: 24, gap: 18 }}
      header={<TopAppBar title="Thanh toán chưa thành công" back={false} />}
    >
      <View style={{ alignItems: 'center', gap: 14 }}>
        <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: colors.errorBg, alignItems: 'center', justifyContent: 'center' }}>
          <CircleX size={62} color={colors.error} strokeWidth={2} />
        </View>
        <Text variant="h1" center>Không thể hoàn tất đơn</Text>
        <Text variant="bodyS" color={colors.textSecondary} center>
          Chưa nhận được xác nhận từ máy chủ. Hãy kiểm tra Đơn hàng trước khi thử lại.
        </Text>
        <View style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.pill, backgroundColor: colors.accent50 }}>
          <Text variant="captionMedium" color={colors.accent500}>
            Giữ túi còn {formatCountdown(secondsLeft)}
          </Text>
        </View>
      </View>

      <Card style={{ gap: 10 }}>
        <RowItem label="Mã lỗi" value={errorCode} />
        {pickupSlot ? <RowItem label="Thời gian nhận" value={pickupSlot} /> : null}
        <RowItem label="Phương thức demo" value={paymentLabel} />
        {Number.isFinite(total) ? <RowItem label="Tổng đơn" value={money(total)} /> : null}
        <View style={{ height: 1, backgroundColor: colors.border }} />
        <Text variant="caption" color={colors.textSecondary}>{errorMessage}</Text>
      </Card>

      <Card style={{ backgroundColor: colors.infoBg, borderColor: colors.infoBg }}>
        <Text variant="caption" color={colors.textSecondary}>
          Đồng hồ là thời gian demo để thử lại; server chỉ trừ tồn kho khi đơn được tạo thành công.
        </Text>
      </Card>

      <View style={{ gap: 10 }}>
        <Button label="Thử lại" disabled={expired || items.length === 0} onPress={retry} />
        <Button label="Đổi phương thức thanh toán" variant="secondary" onPress={() => router.push('/buyer/payment-method')} />
      </View>
    </Screen>
  );
}

function RowItem({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
      <Text variant="bodyS" color={colors.textSecondary}>{label}</Text>
      <Text variant="bodySMedium" style={{ flex: 1, textAlign: 'right' }}>{value}</Text>
    </View>
  );
}
