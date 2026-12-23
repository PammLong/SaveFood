import { useMemo, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CreditCard, Info, MessageCircle, Phone, Send, X } from 'lucide-react-native';
import { api, errorMessage, imageUrl } from '@/api/client';
import type { Message, Order } from '@/api/types';
import { Button, Card, Divider, Footer, Input, Loading, Row, Screen, Text, TopAppBar } from '@/components/ui';
import { colors, radius, shadow } from '@/theme';
import { initials, money, timeVN } from '@/utils/format';

function maskPhone(phone?: string) {
  if (!phone) return 'Chưa có SĐT';
  const cleaned = phone.replace(/\s+/g, '');
  if (cleaned.length < 7) return cleaned;
  return `${cleaned.slice(0, 4)} *** ${cleaned.slice(-3)}`;
}

function paymentLabel(method?: string) {
  switch ((method ?? '').toLowerCase()) {
    case 'momo':
      return 'Khách đã thanh toán qua MoMo';
    case 'zalopay':
      return 'Khách đã thanh toán qua ZaloPay';
    case 'card':
      return 'Khách đã thanh toán bằng thẻ';
    case 'bank':
      return 'Khách đã chuyển khoản ngân hàng';
    case 'cash':
      return 'Thanh toán tiền mặt khi nhận hàng';
    default:
      return method ? `Thanh toán: ${method}` : 'Chưa rõ phương thức thanh toán';
  }
}

export default function StoreOrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const queryClient = useQueryClient();
  const [chatOpen, setChatOpen] = useState(false);
  const [draft, setDraft] = useState('');

  const orderQuery = useQuery({
    queryKey: ['store-order', id],
    queryFn: async () => (await api.get<Order>(`/orders/${id}`)).data,
    enabled: !!id,
  });

  const allOrdersQuery = useQuery({
    queryKey: ['store-orders'],
    queryFn: async () => (await api.get<Order[]>('/orders')).data,
  });

  const messagesQuery = useQuery({
    queryKey: ['order-messages', id],
    queryFn: async () => (await api.get<Message[]>(`/orders/${id}/messages`)).data,
    enabled: !!id && chatOpen,
  });

  const order = orderQuery.data ?? allOrdersQuery.data?.find((o) => o._id === id);

  const buyerOrderCount = useMemo(() => {
    const buyerId = order?.buyer?._id;
    if (!buyerId || !allOrdersQuery.data) return 0;
    return allOrdersQuery.data.filter((o) => o.buyer?._id === buyerId && o.status !== 'cancelled').length;
  }, [order?.buyer?._id, allOrdersQuery.data]);

  const readyMutation = useMutation({
    mutationFn: async () => (await api.post<Order>(`/orders/${id}/ready`)).data,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['store-order', id] }),
        queryClient.invalidateQueries({ queryKey: ['store-orders'] }),
        queryClient.invalidateQueries({ queryKey: ['store-dashboard'] }),
      ]);
      Alert.alert('Đã báo khách hàng', 'Khách đã nhận thông báo túi bất ngờ sẵn sàng.');
    },
    onError: (error) => Alert.alert('Không thể gửi thông báo', errorMessage(error)),
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (text: string) => (await api.post<Message>(`/orders/${id}/messages`, { text })).data,
    onSuccess: async () => {
      setDraft('');
      await queryClient.invalidateQueries({ queryKey: ['order-messages', id] });
    },
    onError: (error) => Alert.alert('Không gửi được tin nhắn', errorMessage(error)),
  });

  const callBuyer = async () => {
    const phone = order?.buyer?.phone;
    if (!phone) {
      Alert.alert('Chưa có số điện thoại', 'Khách hàng chưa cập nhật số điện thoại liên hệ.');
      return;
    }
    const url = `tel:${phone}`;
    const can = await Linking.canOpenURL(url);
    if (can) await Linking.openURL(url);
    else Alert.alert('Số điện thoại khách', phone);
  };

  const handleNotifyReady = () => {
    if (!order) return;
    if (order.status === 'ready') {
      Alert.alert('Túi đã sẵn sàng', 'Bạn đã báo khách trước đó. Bạn có muốn nhắn tin trực tiếp cho khách không?', [
        { text: 'Đóng', style: 'cancel' },
        { text: 'Nhắn khách', onPress: () => setChatOpen(true) },
      ]);
      return;
    }
    readyMutation.mutate();
  };

  const statusBanner = order
    ? order.status === 'ready'
      ? { bg: colors.primary50, dot: colors.primary500, color: colors.primary700, text: `Chờ khách nhận · ${order.pickupSlot ?? 'Hôm nay'}` }
      : order.status === 'pending'
        ? { bg: colors.accent50, dot: colors.accent500, color: colors.accent500, text: `Chờ xác nhận · ${order.pickupSlot ?? 'Hôm nay'}` }
        : order.status === 'completed'
          ? { bg: colors.primary50, dot: colors.success, color: colors.primary700, text: `Đã giao lúc ${timeVN(order.completedAt ?? order.createdAt)}` }
          : { bg: colors.errorBg, dot: colors.error, color: colors.error, text: `Đã hủy${order.cancelReason ? ` · ${order.cancelReason}` : ''}` }
    : undefined;

  const buyerAvatar = imageUrl(order?.buyer?.avatar);
  const netRevenue = Math.round((order?.total ?? 0) * 0.9);
  const canProcess = order?.status === 'pending' || order?.status === 'ready';

  return (
    <>
      <Screen
        bg={colors.bg}
        scroll
        header={<TopAppBar title={order ? `Đơn #${order.code}` : 'Chi tiết đơn'} />}
        contentStyle={{ paddingTop: 4, paddingBottom: 16, gap: 12 }}
        footer={
          order ? (
            <Footer style={{ backgroundColor: colors.bg, gap: 12, paddingBottom: 12 }}>
              {canProcess ? (
                <>
                  <Button
                    label="Quét mã QR khi khách đến"
                    onPress={() => router.push({ pathname: '/store/order-scan', params: { orderId: order._id } })}
                  />
                  <Button
                    label="Báo khách: túi đã sẵn sàng"
                    variant="secondary"
                    loading={readyMutation.isPending}
                    onPress={handleNotifyReady}
                  />
                </>
              ) : (
                <Button
                  label="Xem lịch sử đơn"
                  variant="secondary"
                  onPress={() => router.push('/store/order-history')}
                />
              )}
            </Footer>
          ) : undefined
        }
      >
        {orderQuery.isLoading && !order ? <Loading style={{ minHeight: 220 }} /> : null}

        {orderQuery.isError && !order ? (
          <Card style={{ alignItems: 'center', gap: 12, paddingVertical: 24 }}>
            <Text variant="bodyS" color={colors.error} center>
              {errorMessage(orderQuery.error)}
            </Text>
            <Button label="Thử lại" size="S" variant="secondary" full={false} onPress={() => orderQuery.refetch()} />
          </Card>
        ) : null}

        {order && statusBanner ? (
          <>
            <Row
              gap={8}
              style={{
                backgroundColor: statusBanner.bg,
                borderRadius: radius.md,
                paddingHorizontal: 14,
                paddingVertical: 10,
              }}
            >
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: statusBanner.dot }} />
              <Text variant="bodySMedium" color={statusBanner.color} style={{ flex: 1 }}>
                {statusBanner.text}
              </Text>
            </Row>

            <Card style={{ paddingHorizontal: 12, paddingVertical: 16, gap: 10, borderWidth: 0, ...shadow.card }}>
              <Row gap={8}>
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    backgroundColor: colors.primary50,
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                  }}
                >
                  {buyerAvatar ? (
                    <Image source={{ uri: buyerAvatar }} style={{ width: 44, height: 44 }} resizeMode="cover" />
                  ) : (
                    <Text variant="bodySMedium" color={colors.primary700}>
                      {initials(order.buyer?.name)}
                    </Text>
                  )}
                </View>

                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text variant="bodyMedium" numberOfLines={1}>
                    {order.buyer?.name ?? 'Khách hàng'}
                  </Text>
                  <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>
                    {maskPhone(order.buyer?.phone)} ·{' '}
                    {buyerOrderCount > 1 ? `Khách quen (${buyerOrderCount} đơn)` : 'Khách đặt lần đầu'}
                  </Text>
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Nhắn tin cho khách"
                  onPress={() => router.push({ pathname: '/store/order-chat', params: { id: order._id } })}
                  style={({ pressed }) => ({
                    width: 34,
                    height: 34,
                    borderRadius: 17,
                    backgroundColor: colors.primary50,
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: pressed ? 0.7 : 1,
                  })}
                >
                  <MessageCircle size={18} color={colors.primary500} strokeWidth={2} />
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Gọi điện cho khách"
                  onPress={callBuyer}
                  style={({ pressed }) => ({
                    width: 34,
                    height: 34,
                    borderRadius: 17,
                    backgroundColor: colors.primary50,
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: pressed ? 0.7 : 1,
                  })}
                >
                  <Phone size={18} color={colors.primary500} strokeWidth={2} />
                </Pressable>
              </Row>

              {order.note ? (
                <Row
                  gap={8}
                  style={{
                    alignItems: 'flex-start',
                    backgroundColor: colors.bg,
                    borderRadius: 10,
                    padding: 10,
                  }}
                >
                  <Info size={18} color={colors.textSecondary} strokeWidth={2} style={{ marginTop: 1 }} />
                  <Text variant="bodyS" style={{ flex: 1 }}>
                    Ghi chú: “{order.note}”
                  </Text>
                </Row>
              ) : null}
            </Card>

            <Card style={{ padding: 16, gap: 8, borderWidth: 0, ...shadow.card }}>
              <Text variant="bodySMedium">Sản phẩm</Text>

              <Row between>
                <Text variant="bodyS" color={colors.textSecondary} style={{ flex: 1 }} numberOfLines={2}>
                  {order.qty} × {order.bag?.title ?? 'Túi bất ngờ'}
                </Text>
                <Text variant="bodySMedium">{money(order.subtotal || order.total)}</Text>
              </Row>

              {order.discount > 0 ? (
                <Row between>
                  <Text variant="bodyS" color={colors.textSecondary}>
                    Giảm giá voucher
                  </Text>
                  <Text variant="bodySMedium" color={colors.primary700}>
                    -{money(order.discount)}
                  </Text>
                </Row>
              ) : null}

              <Divider style={{ marginVertical: 2 }} />

              <Row between>
                <Text variant="bodyS" color={colors.textSecondary}>
                  Cửa hàng nhận (sau phí 10%)
                </Text>
                <Text variant="h3" color={colors.primary500}>
                  {money(netRevenue)}
                </Text>
              </Row>
            </Card>

            <Row gap={8} style={{ paddingHorizontal: 2 }}>
              <CreditCard size={19} color={colors.textSecondary} strokeWidth={2} />
              <Text variant="bodyS" color={colors.textSecondary}>
                {paymentLabel(order.paymentMethod)}
              </Text>
            </Row>
          </>
        ) : null}
      </Screen>

      <Modal visible={chatOpen} transparent animationType="slide" onRequestClose={() => setChatOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: colors.overlay }}
        >
          <View
            style={{
              backgroundColor: colors.surface,
              borderTopLeftRadius: radius.xl,
              borderTopRightRadius: radius.xl,
              maxHeight: '75%',
              padding: 16,
              gap: 12,
            }}
          >
            <Row between>
              <Text variant="h3">Nhắn {order?.buyer?.name ?? 'khách hàng'}</Text>
              <Pressable onPress={() => setChatOpen(false)} hitSlop={8}>
                <X size={22} color={colors.text} />
              </Pressable>
            </Row>

            <Divider />

            <ScrollView style={{ maxHeight: 280 }} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
              {messagesQuery.isLoading ? <Loading style={{ padding: 16 }} /> : null}
              {!messagesQuery.isLoading && (messagesQuery.data?.length ?? 0) === 0 ? (
                <Text variant="bodyS" color={colors.textSecondary} center style={{ paddingVertical: 20 }}>
                  Chưa có tin nhắn nào. Gửi lời nhắn đầu tiên cho khách!
                </Text>
              ) : null}
              {messagesQuery.data?.map((msg) => {
                const mine = msg.sender === 'store';
                return (
                  <View
                    key={msg._id}
                    style={{
                      alignSelf: mine ? 'flex-end' : 'flex-start',
                      maxWidth: '80%',
                      backgroundColor: mine ? colors.primary500 : colors.bg,
                      borderRadius: radius.md,
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                    }}
                  >
                    <Text variant="bodyS" color={mine ? colors.onPrimary : colors.text}>
                      {msg.text}
                    </Text>
                  </View>
                );
              })}
            </ScrollView>

            <Row gap={8}>
              <Input
                value={draft}
                onChangeText={setDraft}
                placeholder="Nhập tin nhắn..."
                containerStyle={{ flex: 1 }}
              />
              <Pressable
                disabled={!draft.trim() || sendMessageMutation.isPending}
                onPress={() => sendMessageMutation.mutate(draft.trim())}
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: radius.md,
                  backgroundColor: draft.trim() ? colors.primary500 : colors.border,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Send size={20} color={draft.trim() ? colors.onPrimary : colors.textTertiary} />
              </Pressable>
            </Row>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

