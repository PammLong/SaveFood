import { useEffect, useRef } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { Wifi } from 'lucide-react-native';
import { api, errorMessage, SERVER_URL } from '@/api/client';
import type { Order } from '@/api/types';
import { Card, Screen, Text } from '@/components/ui';
import { useCart } from '@/context/cart';
import { useCheckout } from '@/context/checkout';
import { colors } from '@/theme';
import { voucherDiscount } from '@/utils/vouchers';

type CreatedOrders = {
  orders: Order[];
  completedBagIds: string[];
  voucherUsed: boolean;
  failure: unknown | null;
};

export default function PaymentProcessing() {
  const { items, clear, remove } = useCart();
  const { paymentMethod, selectedVoucher, markVoucherUsed } = useCheckout();
  const params = useLocalSearchParams<{ pickupSlot?: string; note?: string; total?: string; expiresAt?: string }>();
  const queryClient = useQueryClient();
  const started = useRef(false);
  const pickupSlot = typeof params.pickupSlot === 'string' ? params.pickupSlot : '';
  const note = typeof params.note === 'string' ? params.note : '';
  const paymentLabel = paymentMethod === 'cash' ? 'Tiền mặt khi nhận' : 'Phương thức demo';
  const connectionLabel = SERVER_URL.startsWith('https://') ? 'Kết nối bảo mật' : 'Kết nối demo';

  const submitOrders = async (): Promise<CreatedOrders> => {
    if (items.length === 0) throw new Error('Giỏ hàng đang trống.');
    if (!pickupSlot) throw new Error('Vui lòng chọn khung giờ nhận túi.');
    const firstSubtotal = items[0].bag.price * items[0].qty;
    if (selectedVoucher && voucherDiscount(selectedVoucher, firstSubtotal) <= 0) {
      throw new Error('Voucher không còn đủ điều kiện cho đơn đầu tiên.');
    }

    const orders: Order[] = [];
    const completedBagIds: string[] = [];
    let voucherUsed = false;

    for (const item of items) {
      const applyVoucher = !!selectedVoucher && !voucherUsed;
      try {
        const response = await api.post<Order>('/orders', {
          bagId: item.bag._id,
          qty: item.qty,
          pickupSlot,
          paymentMethod: 'cash',
          voucherId: applyVoucher ? selectedVoucher._id : undefined,
          note: note.trim() || undefined,
        });
        orders.push(response.data);
        completedBagIds.push(item.bag._id);
        if (applyVoucher) voucherUsed = true;
      } catch (error) {
        if (orders.length === 0) throw error;
        return { orders, completedBagIds, voucherUsed, failure: error };
      }
    }
    return { orders, completedBagIds, voucherUsed, failure: null };
  };

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void submitOrders()
      .then(async (result) => {
        if (result.completedBagIds.length === items.length) clear();
        else result.completedBagIds.forEach(remove);

        if (result.voucherUsed && selectedVoucher) markVoucherUsed(selectedVoucher);
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ['buyer-orders'] }),
          queryClient.invalidateQueries({ queryKey: ['bags'] }),
          queryClient.invalidateQueries({ queryKey: ['store-orders'] }),
          queryClient.invalidateQueries({ queryKey: ['store-dashboard'] }),
          ...(result.voucherUsed ? [queryClient.invalidateQueries({ queryKey: ['buyer-vouchers'] })] : []),
        ]);

        const firstOrder = result.orders[0];
        const total = result.orders.reduce((sum, order) => sum + order.total, 0);
        const kgSaved = items
          .filter((item) => result.completedBagIds.includes(item.bag._id))
          .reduce((sum, item) => sum + (item.bag.weightKg ?? 1) * item.qty, 0);
        router.replace({
          pathname: '/buyer/order-success',
          params: {
            orderCode: firstOrder.code,
            orderId: firstOrder._id,
            pickupCode: firstOrder.pickupCode,
            storeName: firstOrder.store?.name ?? items[0].bag.store?.name ?? 'Cửa hàng',
            pickupSlot: firstOrder.pickupSlot ?? pickupSlot,
            total: String(total),
            orderCount: String(result.orders.length),
            itemCount: String(items.length),
            remainingCount: String(items.length - result.orders.length),
            failureMessage: result.failure ? errorMessage(result.failure) : '',
            kgSaved: String(kgSaved),
          },
        });
      })
      .catch((error: unknown) => {
        router.replace({
          pathname: '/buyer/payment-failed',
          params: {
            pickupSlot,
            note,
            total: typeof params.total === 'string' ? params.total : '',
            expiresAt: typeof params.expiresAt === 'string' ? params.expiresAt : String(Date.now() + 10 * 60 * 1000),
            errorCode: 'ORDER_FAILED',
            errorMessage: errorMessage(error),
          },
        });
      });
  }, []);

  return (
    <Screen padded={false} contentStyle={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32, gap: 18 }}>
      <View style={{ width: 112, height: 112, borderRadius: 56, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={colors.primary500} />
      </View>
      <Text variant="h2" center>Đang xử lý thanh toán</Text>
      <Text variant="bodyS" color={colors.textSecondary} center>
        FoodSave đang gửi đơn hàng. Vui lòng không đóng ứng dụng.
      </Text>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 999 }}>
        <Wifi size={15} color={colors.primary700} />
        <Text variant="caption" color={colors.primary700}>{connectionLabel} · {paymentLabel}</Text>
      </Card>
      {paymentMethod !== 'cash' ? (
        <DemoPaymentNote />
      ) : null}
    </Screen>
  );
}

function DemoPaymentNote() {
  return (
    <Text variant="caption" color={colors.textTertiary} center>
      Ví/thẻ đang ở chế độ mô phỏng; server sẽ tạo đơn với tiền mặt khi nhận.
    </Text>
  );
}
