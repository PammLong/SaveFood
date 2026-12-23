import { useMemo, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Info, Star } from 'lucide-react-native';
import { api, errorMessage, imageUrl } from '@/api/client';
import type { Review } from '@/api/types';
import { Button, Card, Chip, Footer, Loading, Row, Screen, Text, TopAppBar } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { colors, fonts, radius } from '@/theme';
import { initials, timeAgo } from '@/utils/format';

const MAX_LEN = 500;

const SUGGESTIONS = [
  {
    label: 'Cảm ơn bạn đã ủng hộ!',
    build: (name: string, storeName: string) =>
      `Cảm ơn bạn ${name} đã ủng hộ ${storeName}! Rất mong được đón bạn quay lại trong những túi bất ngờ tiếp theo nhé.`,
  },
  {
    label: 'Rất vui vì bạn hài lòng',
    build: (name: string, storeName: string) =>
      `${storeName} rất vui khi bạn ${name} hài lòng với túi bất ngờ lần này. Chúc bạn một ngày thật vui và hẹn gặp lại!`,
  },
  {
    label: 'Chúng tôi sẽ cải thiện',
    build: (name: string, storeName: string) =>
      `Cảm ơn góp ý chân thành từ bạn ${name}. ${storeName} đã ghi nhận và sẽ cải thiện chất lượng túi trong các khung giờ tiếp theo.`,
  },
] as const;

export default function StoreReviewReplyScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const queryClient = useQueryClient();
  const { store } = useAuth();

  const reviewsQuery = useQuery({
    queryKey: ['store-reviews'],
    queryFn: async () => (await api.get<Review[]>('/stores/mine/reviews')).data,
  });

  const review = useMemo(
    () => reviewsQuery.data?.find((r) => r._id === id),
    [reviewsQuery.data, id],
  );

  const [selectedChip, setSelectedChip] = useState<string | null>(null);
  const [reply, setReply] = useState('');
  const [focused, setFocused] = useState(false);

  const replyMutation = useMutation({
    mutationFn: async (text: string) =>
      (await api.patch<Review>(`/stores/mine/reviews/${id}`, { reply: text })).data,
    onSuccess: async (updated) => {
      queryClient.setQueryData<Review[]>(['store-reviews'], (old) =>
        old ? old.map((item) => (item._id === updated._id ? { ...item, reply: updated.reply } : item)) : old,
      );
      await queryClient.invalidateQueries({ queryKey: ['store-reviews'] });
      Alert.alert('Đã gửi phản hồi', 'Phản hồi của cửa hàng đã hiển thị công khai.', [
        { text: 'Xong', onPress: () => router.back() },
      ]);
    },
    onError: (error) => Alert.alert('Không thể gửi phản hồi', errorMessage(error)),
  });

  const handleSelectSuggestion = (label: string, text: string) => {
    setSelectedChip(label);
    setReply(text.slice(0, MAX_LEN));
  };

  const buyerName = review?.buyer?.name ?? 'bạn';
  const shortName = buyerName.trim().split(/\s+/).slice(-1)[0] || 'bạn';
  const storeName = store?.name ?? 'cửa hàng';
  const avatar = imageUrl(review?.buyer?.avatar);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen
        bg={colors.surface}
        scroll
        header={<TopAppBar title="Phản hồi đánh giá" />}
        contentStyle={{ paddingTop: 4, paddingBottom: 16, gap: 14 }}
        footer={
          review ? (
            <Footer style={{ backgroundColor: colors.surface, paddingBottom: 12 }}>
              <Button
                label="Gửi phản hồi"
                disabled={!reply.trim()}
                loading={replyMutation.isPending}
                onPress={() => replyMutation.mutate(reply.trim())}
              />
            </Footer>
          ) : undefined
        }
      >
        {reviewsQuery.isLoading && !review ? <Loading style={{ minHeight: 220 }} /> : null}

        {!reviewsQuery.isLoading && !review ? (
          <Card style={{ alignItems: 'center', gap: 12, paddingVertical: 24 }}>
            <Text variant="h3">Không tìm thấy đánh giá</Text>
            <Button label="Quay lại" size="S" variant="secondary" full={false} onPress={() => router.back()} />
          </Card>
        ) : null}

        {review ? (
          <>
            <Card style={{ gap: 10, padding: 16 }}>
              <Row gap={10}>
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
                  {avatar ? (
                    <Image source={{ uri: avatar }} style={{ width: 40, height: 40 }} resizeMode="cover" />
                  ) : (
                    <Text variant="bodySMedium" color={colors.primary700}>
                      {initials(review.buyer?.name)}
                    </Text>
                  )}
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text variant="bodySMedium" numberOfLines={1}>
                    {review.buyer?.name ?? 'Khách hàng'}
                  </Text>
                  <Text variant="caption" color={colors.textTertiary}>
                    {timeAgo(review.createdAt)}
                  </Text>
                </View>
                <Row gap={2}>
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star
                      key={i}
                      size={14}
                      color={i <= review.rating ? colors.warning : colors.border}
                      fill={i <= review.rating ? colors.warning : colors.border}
                    />
                  ))}
                </Row>
              </Row>
              {review.comment ? <Text variant="bodyS">{review.comment}</Text> : null}
            </Card>

            <Text variant="bodySMedium" color={colors.textSecondary}>
              Gợi ý nhanh
            </Text>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {SUGGESTIONS.map((item) => (
                <Chip
                  key={item.label}
                  label={item.label}
                  selected={selectedChip === item.label}
                  onPress={() => handleSelectSuggestion(item.label, item.build(shortName, storeName))}
                />
              ))}
            </View>

            <View style={{ gap: 6 }}>
              <View
                style={{
                  minHeight: 130,
                  borderRadius: radius.md,
                  borderWidth: focused ? 1.5 : 1,
                  borderColor: focused ? colors.primary500 : colors.border,
                  backgroundColor: colors.surface,
                  padding: 14,
                }}
              >
                <TextInput
                  multiline
                  maxLength={MAX_LEN}
                  value={reply}
                  onChangeText={(value) => {
                    setReply(value);
                    if (selectedChip) setSelectedChip(null);
                  }}
                  onFocus={() => setFocused(true)}
                  onBlur={() => setFocused(false)}
                  placeholder="Nhập lời phản hồi tới khách hàng..."
                  placeholderTextColor={colors.textTertiary}
                  style={{
                    minHeight: 100,
                    fontFamily: fonts.regular,
                    fontSize: 14,
                    lineHeight: 20,
                    color: colors.text,
                    textAlignVertical: 'top',
                    paddingVertical: 0,
                  }}
                />
              </View>
              <Text variant="caption" color={colors.textTertiary} style={{ alignSelf: 'flex-end' }}>
                {reply.length}/{MAX_LEN}
              </Text>
            </View>

            <Row
              gap={8}
              style={{
                alignItems: 'flex-start',
                backgroundColor: colors.bg,
                borderRadius: radius.md,
                padding: 12,
              }}
            >
              <Info size={19} color={colors.textSecondary} strokeWidth={2} style={{ marginTop: 1 }} />
              <Text variant="bodyS" color={colors.textSecondary} style={{ flex: 1 }}>
                Phản hồi sẽ hiển thị công khai dưới đánh giá của khách.
              </Text>
            </Row>
          </>
        ) : null}
      </Screen>
    </KeyboardAvoidingView>
  );
}

