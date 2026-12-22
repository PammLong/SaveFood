import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, CircleDollarSign } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { Order } from '@/api/types';
import { Button, Card, Input, Loading, Radio, Row, Screen, Text, TopAppBar } from '@/components/ui';
import { colors } from '@/theme';
import { money } from '@/utils/format';

const REASONS = ['Tôi đổi ý', 'Chọn nhầm sản phẩm', 'Không thể đến nhận đúng giờ', 'Tìm được lựa chọn khác', 'Lý do khác'];

export default function OrderCancel() {
  const { orderId } = useLocalSearchParams<{ orderId?: string }>();
  const id = typeof orderId === 'string' ? orderId : '';
  const queryClient = useQueryClient();
  const [reason, setReason] = useState(REASONS[0]);
  const [note, setNote] = useState('');
  const orderQuery = useQuery({
    queryKey: ['buyer-order', id],
    queryFn: async () => (await api.get<Order>(`/orders/${id}`)).data,
    enabled: !!id,
  });
  const cancelMutation = useMutation({
    mutationFn: async () => {
      const fullReason = note.trim() ? `${reason}: ${note.trim()}` : reason;
      return (await api.post<Order>(`/orders/${id}/cancel`, { reason: fullReason })).data;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['buyer-orders'] }),
        queryClient.invalidateQueries({ queryKey: ['buyer-order', id] }),
        queryClient.invalidateQueries({ queryKey: ['buyer-vouchers'] }),
        queryClient.invalidateQueries({ queryKey: ['bags'] }),
      ]);
      router.replace('/buyer/orders');
    },
  });

  const confirmCancel = () => {
    Alert.alert('Xác nhận hủy đơn?', `Đơn #${orderQuery.data?.code ?? ''} sẽ được hủy.`, [
      { text: 'Giữ đơn', style: 'cancel' },
      { text: 'Xác nhận hủy', style: 'destructive', onPress: () => cancelMutation.mutate() },
    ]);
  };

  return (
    <Screen
      scroll
      header={<TopAppBar title="Hủy đơn hàng" onBack={() => router.back()} />}
      contentStyle={{ paddingTop: 8, paddingBottom: 24, gap: 16 }}
      footer={orderQuery.data ? (
        <View style={{ borderTopWidth: 1, borderTopColor: colors.border, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8, backgroundColor: colors.bg }}>
          <Button label="Xác nhận hủy đơn" variant="danger" loading={cancelMutation.isPending} onPress={confirmCancel} disabled={orderQuery.data.status === 'cancelled' || orderQuery.data.status === 'completed'} />
        </View>
      ) : undefined}
    >
      {orderQuery.isLoading ? <Loading style={{ minHeight: 220 }} /> : null}
      {orderQuery.isError ? <Text color={colors.error} center>{errorMessage(orderQuery.error)}</Text> : null}
      {orderQuery.data ? (
        <>
          <Card style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, backgroundColor: colors.warningBg, borderColor: colors.warningBg }}>
            <AlertTriangle size={21} color={colors.warning} />
            <View style={{ flex: 1, gap: 3 }}>
              <Text variant="bodySMedium">Bạn chắc chắn muốn hủy?</Text>
              <Text variant="caption" color={colors.textSecondary}>Cửa hàng sẽ nhận được thông báo và túi được trả lại kho.</Text>
            </View>
          </Card>

          <Card style={{ gap: 10 }}>
            <Text variant="h3">Chọn lý do hủy</Text>
            {REASONS.map((item) => (
              <Pressable key={item} onPress={() => setReason(item)} style={{ minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Radio checked={reason === item} />
                <Text variant="bodyS">{item}</Text>
              </Pressable>
            ))}
            <Input label="Ghi chú thêm (không bắt buộc)" value={note} onChangeText={setNote} placeholder="Chia sẻ thêm lý do của bạn" multiline />
          </Card>

          <Card style={{ gap: 10 }}>
            <Row gap={8}>
              <CircleDollarSign size={20} color={colors.primary500} />
              <Text variant="h3">Thông tin hoàn tiền</Text>
            </Row>
            <Row between>
              <Text variant="bodyS" color={colors.textSecondary}>Giá trị đơn hàng</Text>
              <Text variant="bodySMedium">{money(orderQuery.data.total)}</Text>
            </Row>
            <Row between>
              <Text variant="bodySMedium">Số tiền dự kiến hoàn</Text>
              <Text variant="h3" color={colors.primary700}>{money(orderQuery.data.total)}</Text>
            </Row>
            <Text variant="caption" color={colors.textSecondary}>
              Đơn demo thanh toán khi nhận nên chưa phát sinh giao dịch hoàn tiền trực tuyến.
            </Text>
          </Card>
          {cancelMutation.isError ? <Text variant="caption" color={colors.error}>{errorMessage(cancelMutation.error)}</Text> : null}
          <Text variant="caption" color={colors.textTertiary} center>
            Hủy đơn chỉ áp dụng khi đơn đang chờ xác nhận hoặc sẵn sàng nhận.
          </Text>
        </>
      ) : null}
    </Screen>
  );
}
