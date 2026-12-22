import { useMemo, useState } from 'react';
import { Image, RefreshControl, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Star } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { Review } from '@/api/types';
import { Button, Card, Chip, Loading, Row, Screen, Text, TopAppBar } from '@/components/ui';
import { colors } from '@/theme';

type ReviewResponse = {
  reviews: Review[];
  distribution: { star: number; count: number }[];
};
const FILTERS = ['Tất cả', 'Có ảnh', '5 sao', '4 sao'];

export default function BuyerReviews() {
  const { storeId } = useLocalSearchParams<{ storeId?: string }>();
  const [filter, setFilter] = useState('Tất cả');
  const reviewsQuery = useQuery({
    queryKey: ['buyer-store-reviews', storeId],
    enabled: !!storeId,
    queryFn: async () => (await api.get<ReviewResponse>(`/stores/${storeId}/reviews`)).data,
  });
  const reviews = useMemo(() => (reviewsQuery.data?.reviews ?? []).filter((review) => {
    if (filter === '5 sao') return review.rating === 5;
    if (filter === '4 sao') return review.rating === 4;
    if (filter === 'Có ảnh') return false;
    return true;
  }), [filter, reviewsQuery.data]);
  const distribution = reviewsQuery.data?.distribution ?? [];
  const total = distribution.reduce((sum, item) => sum + item.count, 0);
  const average = total ? distribution.reduce((sum, item) => sum + item.star * item.count, 0) / total : 0;

  return (
    <Screen
      scroll
      contentStyle={{ paddingBottom: 24, gap: 16 }}
      refreshControl={<RefreshControl refreshing={reviewsQuery.isRefetching} onRefresh={() => reviewsQuery.refetch()} tintColor={colors.primary500} colors={[colors.primary500]} />}
      header={<TopAppBar title="Đánh giá" onBack={() => router.back()} />}
    >
      {reviewsQuery.isLoading ? <Loading style={{ minHeight: 180 }} /> : null}
      {reviewsQuery.isError ? (
        <Card style={{ alignItems: 'center', gap: 10 }}>
          <Text variant="bodyS" color={colors.error} center>{errorMessage(reviewsQuery.error)}</Text>
          <Button label="Thử lại" size="S" variant="secondary" onPress={() => reviewsQuery.refetch()} />
        </Card>
      ) : null}
      {reviewsQuery.data ? (
        <>
          <Card style={{ flexDirection: 'row', gap: 18, alignItems: 'center' }}>
            <View style={{ alignItems: 'center', gap: 5 }}>
              <Text variant="h1">{average.toFixed(1)}</Text>
              <Row gap={2}>{[1, 2, 3, 4, 5].map((star) => <Star key={star} size={13} color={colors.accent500} fill={colors.accent500} />)}</Row>
              <Text variant="caption" color={colors.textSecondary}>{total} đánh giá</Text>
            </View>
            <View style={{ flex: 1, gap: 6 }}>
              {[5, 4, 3, 2, 1].map((star) => {
                const count = distribution.find((entry) => entry.star === star)?.count ?? 0;
                return (
                  <Row key={star} gap={6}>
                    <Text variant="caption" style={{ width: 14 }}>{star}</Text>
                    <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.border, overflow: 'hidden' }}>
                      <View style={{ width: `${total ? count / total * 100 : 0}%`, height: '100%', backgroundColor: colors.accent500 }} />
                    </View>
                    <Text variant="caption" color={colors.textSecondary} style={{ width: 24, textAlign: 'right' }}>{count}</Text>
                  </Row>
                );
              })}
            </View>
          </Card>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {FILTERS.map((item) => <Chip key={item} label={item} selected={filter === item} onPress={() => setFilter(item)} />)}
          </View>
          {reviews.length ? reviews.map((review) => (
            <Card key={review._id} style={{ gap: 8 }}>
              <Row between>
                <Row gap={8}>
                  <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center' }}>
                    {review.buyer?.avatar ? <Image source={{ uri: review.buyer.avatar }} style={{ width: 36, height: 36, borderRadius: 18 }} /> : <Text variant="captionMedium" color={colors.primary700}>{(review.buyer?.name ?? 'B').slice(0, 1)}</Text>}
                  </View>
                  <View><Text variant="bodySMedium">{review.buyer?.name ?? 'Người mua'}</Text><Text variant="caption" color={colors.textSecondary}>{new Date(review.createdAt).toLocaleDateString('vi-VN')}</Text></View>
                </Row>
                <Row gap={2}>{Array.from({ length: review.rating }).map((_, index) => <Star key={index} size={13} color={colors.accent500} fill={colors.accent500} />)}</Row>
              </Row>
              {review.comment ? <Text variant="bodyS">{review.comment}</Text> : <Text variant="bodyS" color={colors.textSecondary}>Giao dịch tốt, cảm ơn cửa hàng!</Text>}
              {review.tags?.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{review.tags.map((tag) => <Chip key={tag} label={tag} />)}</View> : null}
              {review.reply ? <View style={{ padding: 10, borderRadius: 10, backgroundColor: colors.bg, gap: 4 }}><Text variant="captionMedium">Phản hồi từ cửa hàng</Text><Text variant="caption" color={colors.textSecondary}>{review.reply}</Text></View> : null}
            </Card>
          )) : (
            <Card style={{ alignItems: 'center', paddingVertical: 24 }}>
              <Text variant="bodyS" color={colors.textSecondary}>{filter === 'Có ảnh' ? 'Chưa có đánh giá kèm hình ảnh.' : 'Chưa có đánh giá phù hợp.'}</Text>
            </Card>
          )}
        </>
      ) : null}
    </Screen>
  );
}
