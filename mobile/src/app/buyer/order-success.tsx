import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Check, Leaf } from 'lucide-react-native';
import { Button, Card, Screen, Text } from '@/components/ui';
import { colors } from '@/theme';
import { money, num } from '@/utils/format';

export default function OrderSuccess() {
  const params = useLocalSearchParams<{
    orderCode?: string;
    orderId?: string;
    pickupCode?: string;
    storeName?: string;
    pickupSlot?: string;
    total?: string;
    orderCount?: string;
    itemCount?: string;
    remainingCount?: string;
    failureMessage?: string;
    kgSaved?: string;
  }>();
  const orderCode = typeof params.orderCode === 'string' ? params.orderCode : '';
  const orderId = typeof params.orderId === 'string' ? params.orderId : '';
  const pickupCode = typeof params.pickupCode === 'string' ? params.pickupCode : '';
  const storeName = typeof params.storeName === 'string' ? params.storeName : '';
  const pickupSlot = typeof params.pickupSlot === 'string' ? params.pickupSlot : '';
  const total = Number(params.total);
  const kgSaved = Number(params.kgSaved);
  const orderCount = Number(params.orderCount);
  const itemCount = Number(params.itemCount);
  const remainingCount = Number(params.remainingCount);
  const failureMessage = typeof params.failureMessage === 'string' ? params.failureMessage : '';
  const partial = Number.isFinite(remainingCount) && remainingCount > 0;
  const multipleOrders = Number.isFinite(orderCount) && orderCount > 1;
  const hasOrder = !!orderCode && Number.isFinite(total);
  const qrPayload = orderId && pickupCode ? `FOODSAVE:${orderId}:${pickupCode}` : '';

  return (
    <Screen padded={false} contentStyle={{ flex: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 24, gap: 18 }}>
      {!hasOrder ? (
        <Card style={{ alignItems: 'center', gap: 12 }}>
          <Text variant="h3" center>Không tìm thấy thông tin đơn hàng</Text>
          <Button label="Xem đơn hàng" onPress={() => router.replace('/buyer/orders')} />
        </Card>
      ) : (
        <>
          <View style={{ alignItems: 'center', gap: 12 }}>
            <View style={{ width: 92, height: 92, borderRadius: 46, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: colors.primary500, alignItems: 'center', justifyContent: 'center' }}>
                <Check size={34} color={colors.onPrimary} strokeWidth={3} />
              </View>
            </View>
            <Text variant="h1" center>{partial ? 'Đã đặt một phần đơn hàng' : 'Đặt túi thành công!'}</Text>
            <Text variant="bodyS" color={colors.textSecondary} center>
              {partial
                ? `Đã tạo ${orderCount} / ${itemCount} đơn. Các túi chưa đặt vẫn được giữ trong giỏ.`
                : `${storeName} đã nhận đơn. Đến đúng giờ và đưa mã nhận túi cho nhân viên nhé.`}
            </Text>
          </View>

          <Card style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text variant="bodyS" color={colors.textSecondary}>{multipleOrders ? 'Mã đơn đầu tiên' : 'Mã đơn'}</Text>
              <Text variant="bodySMedium">#{orderCode}</Text>
            </View>
            {multipleOrders ? (
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text variant="bodyS" color={colors.textSecondary}>Số đơn đã tạo</Text>
                <Text variant="bodySMedium">{orderCount}</Text>
              </View>
            ) : null}
            {storeName ? (
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                <Text variant="bodyS" color={colors.textSecondary}>Nhận tại</Text>
                <Text variant="bodySMedium" style={{ flex: 1, textAlign: 'right' }}>{storeName}</Text>
              </View>
            ) : null}
            {pickupSlot ? (
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                <Text variant="bodyS" color={colors.textSecondary}>Thời gian</Text>
                <Text variant="bodySMedium" style={{ flex: 1, textAlign: 'right' }}>{pickupSlot}</Text>
              </View>
            ) : null}
            <View style={{ height: 1, backgroundColor: colors.border }} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text variant="bodySMedium">Tổng thanh toán khi nhận</Text>
              <Text variant="h3" color={colors.primary700}>{money(total)}</Text>
            </View>
          </Card>

          <Card style={{ flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: colors.primary50, borderColor: colors.primary50 }}>
            <Leaf size={20} color={colors.primary700} />
            <Text variant="bodyS" color={colors.primary700} style={{ flex: 1 }}>
              Bạn vừa góp phần cứu khoảng {num(Number.isFinite(kgSaved) ? kgSaved : 0)} kg thực phẩm khỏi bị lãng phí.
            </Text>
          </Card>

          {partial && failureMessage ? (
            <Card style={{ borderColor: colors.warning, backgroundColor: colors.warningBg }}>
              <Text variant="caption" color={colors.textSecondary}>{failureMessage}</Text>
            </Card>
          ) : null}

          <View style={{ gap: 10 }}>
            {partial ? (
              <Button label="Xem mã QR đơn đầu tiên" disabled={!qrPayload} onPress={() => router.push({ pathname: '/buyer/order-qr', params: { orderId } })} />
            ) : (
              <Button label="Xem mã QR nhận hàng" disabled={!qrPayload} onPress={() => router.push({ pathname: '/buyer/order-qr', params: { orderId } })} />
            )}
            <Button label={partial ? 'Quay lại giỏ hàng' : 'Về trang chủ'} variant="secondary" onPress={() => router.replace(partial ? '/buyer/cart' : '/buyer/home')} />
          </View>
        </>
      )}
    </Screen>
  );
}
