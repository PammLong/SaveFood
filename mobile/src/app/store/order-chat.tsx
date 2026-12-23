import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Camera, Phone, Send } from 'lucide-react-native';
import { api, errorMessage, imageUrl } from '@/api/client';
import type { Message, Order } from '@/api/types';
import { Button, Card, Chip, IconButton, Loading, Row, Text } from '@/components/ui';
import { colors, fonts, radius } from '@/theme';
import { initials, timeVN } from '@/utils/format';

const QUICK_REPLIES = [
  { label: 'Túi đã sẵn sàng', text: 'Chào bạn! Túi bất ngờ của bạn đã được chuẩn bị xong rồi nhé.' },
  { label: 'Sắp đóng cửa', text: 'Tiệm sắp đóng cửa rồi, bạn nhớ ghé sớm để nhận túi nhé!' },
  { label: 'Cảm ơn', text: 'Cảm ơn bạn đã ủng hộ cửa hàng và chung tay giảm lãng phí!' },
] as const;

export default function StoreOrderChatScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const queryClient = useQueryClient();
  const scrollRef = useRef<ScrollView>(null);
  const [draft, setDraft] = useState('');

  const orderQuery = useQuery({
    queryKey: ['store-order', id],
    queryFn: async () => (await api.get<Order>(`/orders/${id}`)).data,
    enabled: !!id,
  });

  const messagesQuery = useQuery({
    queryKey: ['order-messages', id],
    queryFn: async () => (await api.get<Message[]>(`/orders/${id}/messages`)).data,
    enabled: !!id,
    refetchInterval: 6000,
  });

  const order = orderQuery.data;
  const messages = messagesQuery.data ?? [];

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
    }
  }, [messages.length]);

  const sendMutation = useMutation({
    mutationFn: async (text: string) =>
      (await api.post<Message>(`/orders/${id}/messages`, { text })).data,
    onSuccess: async () => {
      setDraft('');
      await queryClient.invalidateQueries({ queryKey: ['order-messages', id] });
    },
    onError: (error) => Alert.alert('Không gửi được tin nhắn', errorMessage(error)),
  });

  const sendText = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || !id || sendMutation.isPending) return;
    sendMutation.mutate(trimmed);
  };

  const callBuyer = async () => {
    const phone = order?.buyer?.phone;
    if (!phone) {
      Alert.alert('Chưa có số điện thoại', 'Khách hàng chưa cập nhật số điện thoại.');
      return;
    }
    const url = `tel:${phone}`;
    if (await Linking.canOpenURL(url)) await Linking.openURL(url);
    else Alert.alert('Số điện thoại khách', phone);
  };

  const lastOutgoingIdx = (() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].sender === 'store') return i;
    }
    return -1;
  })();

  const buyerAvatar = imageUrl(order?.buyer?.avatar);

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: colors.surface }}>
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: colors.bg }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Row
          gap={10}
          style={{
            height: 61,
            paddingHorizontal: 12,
            backgroundColor: colors.surface,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
          }}
        >
          <IconButton icon={ArrowLeft} onPress={() => router.back()} />

          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: colors.primary50,
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
            }}
          >
            {buyerAvatar ? (
              <Image source={{ uri: buyerAvatar }} style={{ width: 40, height: 40 }} resizeMode="cover" />
            ) : (
              <Text variant="bodySMedium" color={colors.primary700}>
                {initials(order?.buyer?.name)}
              </Text>
            )}
          </View>

          <View style={{ flex: 1, minWidth: 0 }}>
            <Text variant="bodyMedium" numberOfLines={1}>
              {order?.buyer?.name ?? 'Khách hàng'}
            </Text>
            <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>
              {order
                ? `Đơn #${order.code} · Nhận ${order.pickupSlot ?? 'hôm nay'}`
                : orderQuery.isError
                  ? 'Không tải được thông tin đơn'
                  : 'Đang tải thông tin...'}
            </Text>
          </View>

          <IconButton
            icon={Phone}
            size={20}
            color={colors.primary500}
            bg={colors.primary50}
            onPress={callBuyer}
          />
        </Row>

        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 16, gap: 10, flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {!id ? (
            <Card style={{ alignItems: 'center', gap: 12 }}>
              <Text variant="bodyS" color={colors.error} center>
                Không tìm thấy mã đơn hàng.
              </Text>
              <Button label="Quay lại" size="S" variant="secondary" onPress={() => router.back()} />
            </Card>
          ) : null}
          {orderQuery.isError ? (
            <Card style={{ alignItems: 'center', gap: 10 }}>
              <Text variant="caption" color={colors.error} center>
                {errorMessage(orderQuery.error)}
              </Text>
              <Button label="Thử tải lại đơn hàng" size="S" variant="secondary" onPress={() => orderQuery.refetch()} />
            </Card>
          ) : null}
          {messagesQuery.isError ? (
            <Card style={{ alignItems: 'center', gap: 10 }}>
              <Text variant="caption" color={colors.error} center>
                {errorMessage(messagesQuery.error)}
              </Text>
              <Button label="Thử tải lại tin nhắn" size="S" variant="secondary" onPress={() => messagesQuery.refetch()} />
            </Card>
          ) : null}
          {messagesQuery.isLoading ? <Loading style={{ minHeight: 160 }} /> : null}

          {!messagesQuery.isLoading && !messagesQuery.isError && messages.length === 0 ? (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 40 }}>
              <Text variant="bodyS" color={colors.textSecondary} center>
                Chưa có tin nhắn nào. Chọn gợi ý nhanh hoặc nhập tin nhắn bên dưới.
              </Text>
            </View>
          ) : null}

          {messages.map((msg, idx) => {
            const mine = msg.sender === 'store';
            const showSeen = mine && idx === lastOutgoingIdx;
            return (
              <View
                key={msg._id}
                style={{
                  alignSelf: mine ? 'flex-end' : 'flex-start',
                  maxWidth: '80%',
                  gap: 4,
                  alignItems: mine ? 'flex-end' : 'flex-start',
                }}
              >
                <View
                  style={{
                    backgroundColor: mine ? colors.primary500 : colors.surface,
                    borderWidth: mine ? 0 : 1,
                    borderColor: colors.border,
                    borderRadius: radius.lg,
                    borderBottomRightRadius: mine ? 4 : radius.lg,
                    borderBottomLeftRadius: mine ? radius.lg : 4,
                    paddingHorizontal: 14,
                    paddingVertical: 10,
                  }}
                >
                  <Text variant="bodyS" color={mine ? colors.onPrimary : colors.text}>
                    {msg.text}
                  </Text>
                </View>
                <Text variant="caption" color={colors.textTertiary}>
                  {timeVN(msg.createdAt)}
                  {showSeen ? ' · Đã xem' : ''}
                </Text>
              </View>
            );
          })}
        </ScrollView>

        <View style={{ paddingBottom: 10, paddingTop: 4 }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 20, gap: 6 }}
          >
            {QUICK_REPLIES.map((item) => (
              <Chip
                key={item.label}
                label={item.label}
                style={{ paddingHorizontal: 12, height: 36 }}
                onPress={() => sendText(item.text)}
              />
            ))}
          </ScrollView>
        </View>

        <Row
          gap={10}
          style={{
            backgroundColor: colors.surface,
            borderTopWidth: 1,
            borderTopColor: colors.border,
            paddingHorizontal: 16,
            paddingVertical: 10,
          }}
        >
          <Pressable
            onPress={() => Alert.alert('Gửi ảnh', 'Hiện tại kênh chat chỉ hỗ trợ tin nhắn văn bản.')}
            hitSlop={8}
          >
            <Camera size={24} color={colors.textSecondary} strokeWidth={2} />
          </Pressable>

          <View
            style={{
              flex: 1,
              minHeight: 42,
              borderRadius: radius.pill,
              backgroundColor: colors.bg,
              paddingHorizontal: 14,
              justifyContent: 'center',
            }}
          >
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Nhập tin nhắn..."
              placeholderTextColor={colors.textTertiary}
              returnKeyType="send"
              onSubmitEditing={() => sendText(draft)}
              style={{
                fontFamily: fonts.regular,
                fontSize: 14,
                color: colors.text,
                paddingVertical: 8,
              }}
            />
          </View>

          <Pressable
            disabled={!draft.trim() || sendMutation.isPending}
            onPress={() => sendText(draft)}
            style={({ pressed }) => ({
              width: 42,
              height: 42,
              borderRadius: 21,
              backgroundColor: draft.trim() ? colors.primary500 : colors.border,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.85 : 1,
            })}
          >
            <Send size={20} color={draft.trim() ? colors.onPrimary : colors.textTertiary} strokeWidth={2} />
          </Pressable>
        </Row>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

