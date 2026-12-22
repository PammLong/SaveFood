import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, RefreshControl, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Send, Store as StoreIcon } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { Message, Order } from '@/api/types';
import { Button, Card, Input, Loading, Screen, Text, TopAppBar } from '@/components/ui';
import { colors, radius } from '@/theme';
import { timeVN } from '@/utils/format';

const QUICK_REPLIES = ['Tôi sẽ đến trong 15 phút', 'Tôi đã đến nơi', 'Cho tôi hỏi về túi hàng'];

export default function OrderChat() {
  const { orderId } = useLocalSearchParams<{ orderId?: string }>();
  const id = typeof orderId === 'string' ? orderId : '';
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState('');
  const orderQuery = useQuery({
    queryKey: ['buyer-order', id],
    queryFn: async () => (await api.get<Order>(`/orders/${id}`)).data,
    enabled: !!id,
  });
  const messagesQuery = useQuery({
    queryKey: ['buyer-order-messages', id],
    queryFn: async () => (await api.get<Message[]>(`/orders/${id}/messages`)).data,
    enabled: !!id,
    refetchInterval: 5000,
  });
  const sendMutation = useMutation({
    mutationFn: async (text: string) => (await api.post<Message>(`/orders/${id}/messages`, { text })).data,
    onSuccess: async () => {
      setDraft('');
      await queryClient.invalidateQueries({ queryKey: ['buyer-order-messages', id] });
    },
  });

  const send = () => {
    const text = draft.trim();
    if (text && !sendMutation.isPending) sendMutation.mutate(text);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen
        scroll
        header={<TopAppBar title="Chat với cửa hàng" onBack={() => router.back()} />}
        contentStyle={{ paddingTop: 8, paddingBottom: 16, gap: 14 }}
        refreshControl={<RefreshControl refreshing={messagesQuery.isRefetching} onRefresh={() => void messagesQuery.refetch()} tintColor={colors.primary500} />}
        footer={
          <View style={{ borderTopWidth: 1, borderTopColor: colors.border, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 8, backgroundColor: colors.bg }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
              <Input value={draft} onChangeText={setDraft} placeholder="Nhập tin nhắn..." returnKeyType="send" onSubmitEditing={send} containerStyle={{ flex: 1 }} />
              <Pressable onPress={send} disabled={!draft.trim() || sendMutation.isPending} style={{ width: 48, height: 48, borderRadius: radius.pill, backgroundColor: !draft.trim() || sendMutation.isPending ? colors.border : colors.primary500, alignItems: 'center', justifyContent: 'center' }}>
                <Send size={20} color={colors.onPrimary} />
              </Pressable>
            </View>
          </View>
        }
      >
        {orderQuery.isLoading ? <Loading style={{ minHeight: 140 }} /> : null}
        {orderQuery.isError ? <Text color={colors.error} center>{errorMessage(orderQuery.error)}</Text> : null}
        {orderQuery.data ? (
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 }}>
            <View style={{ width: 40, height: 40, borderRadius: radius.md, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center' }}>
              <StoreIcon size={20} color={colors.primary500} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="bodySMedium">{orderQuery.data.store?.name ?? 'Cửa hàng FoodSave'}</Text>
              <Text variant="caption" color={colors.textSecondary}>Đơn #{orderQuery.data.code} · {orderQuery.data.bag?.title ?? 'Túi bất ngờ'}</Text>
            </View>
          </Card>
        ) : null}

        <View style={{ gap: 10 }}>
          {messagesQuery.isLoading ? <Loading style={{ minHeight: 100 }} /> : null}
          {messagesQuery.isError ? (
            <Card style={{ alignItems: 'center', gap: 8 }}>
              <Text variant="caption" color={colors.error} center>{errorMessage(messagesQuery.error)}</Text>
              <Button label="Tải lại tin nhắn" size="S" onPress={() => messagesQuery.refetch()} />
            </Card>
          ) : null}
          {messagesQuery.data?.length === 0 ? (
            <Card style={{ alignItems: 'center', gap: 6, paddingVertical: 22 }}>
              <Text variant="bodySMedium">Bắt đầu cuộc trò chuyện</Text>
              <Text variant="caption" color={colors.textSecondary} center>Hỏi cửa hàng về đơn hàng hoặc thời gian nhận túi.</Text>
            </Card>
          ) : null}
          {messagesQuery.data?.map((message) => {
            const mine = message.sender === 'buyer';
            return (
              <View key={message._id} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '84%', gap: 3 }}>
                <View style={{ paddingHorizontal: 13, paddingVertical: 10, borderRadius: radius.lg, borderBottomRightRadius: mine ? 4 : radius.lg, borderBottomLeftRadius: mine ? radius.lg : 4, backgroundColor: mine ? colors.primary500 : colors.surface, borderWidth: mine ? 0 : 1, borderColor: colors.border }}>
                  <Text variant="bodyS" color={mine ? colors.onPrimary : colors.text}>{message.text}</Text>
                </View>
                <Text variant="caption" color={colors.textTertiary} style={{ alignSelf: mine ? 'flex-end' : 'flex-start' }}>{timeVN(message.createdAt)}</Text>
              </View>
            );
          })}
        </View>

        <View style={{ gap: 8 }}>
          <Text variant="caption" color={colors.textSecondary}>Gợi ý nhanh</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {QUICK_REPLIES.map((reply) => (
              <Pressable key={reply} onPress={() => setDraft(reply)} style={{ borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: colors.primary500, backgroundColor: colors.surface }}>
                <Text variant="captionMedium" color={colors.primary700}>{reply}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        {sendMutation.isError ? <Text variant="caption" color={colors.error}>{errorMessage(sendMutation.error)}</Text> : null}
        <Text variant="caption" color={colors.textTertiary} center>Tin nhắn đồng bộ định kỳ; chưa hỗ trợ chat thời gian thực.</Text>
      </Screen>
    </KeyboardAvoidingView>
  );
}
