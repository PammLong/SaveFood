import { useMemo, useState } from 'react';
import { Image, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { MessageCircle, Star } from 'lucide-react-native';
import { api, errorMessage, imageUrl } from '@/api/client';
import type { Review } from '@/api/types';
import { Button, Card, Chip, Loading, Row, Screen, Text, TopAppBar } from '@/components/ui';
import { colors, fonts, radius, shadow } from '@/theme';
import { initials, timeAgo } from '@/utils/format';

type ReviewFilter = 'all' | 'unreplied' | 'low';

function StarsRow({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <Row gap={2}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={size}
          color={i <= rating ? colors.warning : colors.border}
          fill={i <= rating ? colors.warning : colors.border}
        />
      ))}
    </Row>
  );
}

export default function StoreReviewsScreen() {
  const [filter, setFilter] = useState<ReviewFilter>('unreplied');

  const reviewsQuery = useQuery({
    queryKey: ['store-reviews'],
    queryFn: async () => (await api.get<Review[]>('/stores/mine/reviews')).data,
  });

  const reviews = reviewsQuery.data ?? [];

  const summary = useMemo(() => {
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let sum = 0;
    for (const r of reviews) {
      const star = Math.min(5, Math.max(1, Math.round(r.rating)));
      counts[star] = (counts[star] ?? 0) + 1;
      sum += r.rating;
    }
    const avg = reviews.length > 0 ? sum / reviews.length : 0;
    return { avg, counts, total: reviews.length };
  }, [reviews]);

  const unrepliedCount = useMemo(() => reviews.filter((r) => !r.reply).length, [reviews]);

  const filtered = useMemo(() => {
    if (filter === 'unreplied') return reviews.filter((r) => !r.reply);
    if (filter === 'low') return reviews.filter((r) => r.rating <= 3);
    return reviews;
  }, [reviews, filter]);

  const filterChips: { key: ReviewFilter; label: string }[] = [
    { key: 'all', label: 'Tất cả' },
    { key: 'unreplied', label: `Chưa phản hồi (${unrepliedCount})` },
    { key: 'low', label: '1–3 sao' },
  ];

  return (
    <Screen
      bg={colors.bg}
      scroll
      header={<TopAppBar title="Đánh giá" />}
      contentStyle={{ paddingTop: 4, paddingBottom: 24, gap: 12 }}
      refreshControl={
        <RefreshControl
          refreshing={reviewsQuery.isRefetching}
          onRefresh={() => reviewsQuery.refetch()}
          tintColor={colors.primary500}
          colors={[colors.primary500]}
        />
      }
    >
      {reviewsQuery.isLoading ? <Loading style={{ minHeight: 220 }} /> : null}

      {reviewsQuery.isError ? (
        <Card style={{ alignItems: 'center', gap: 12, paddingVertical: 24 }}>
          <Text variant="bodyS" color={colors.error} center>
            {errorMessage(reviewsQuery.error)}
          </Text>
          <Button label="Thử lại" size="S" variant="secondary" full={false} onPress={() => reviewsQuery.refetch()} />
        </Card>
      ) : null}

      {!reviewsQuery.isLoading && !reviewsQuery.isError ? (
        <>
          <Card
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 20,
              padding: 16,
              borderWidth: 0,
              ...shadow.card,
            }}
          >
            <View style={{ alignItems: 'center', gap: 4 }}>
              <Text style={{ fontFamily: fonts.bold, fontSize: 40, lineHeight: 48 }}>
                {summary.total > 0 ? summary.avg.toFixed(1) : '—'}
              </Text>
              <StarsRow rating={Math.round(summary.avg)} size={14} />
              <Text variant="caption" color={colors.textSecondary}>
                {summary.total} đánh giá
              </Text>
            </View>

            <View style={{ flex: 1, gap: 6 }}>
              {[5, 4, 3, 2, 1].map((star) => {
                const count = summary.counts[star] ?? 0;
                const pct = summary.total > 0 ? (count / summary.total) * 100 : 0;
                return (
                  <Row key={star} gap={8}>
                    <Text
                      variant="captionMedium"
                      color={colors.textSecondary}
                      style={{ width: 10, textAlign: 'center' }}
                    >
                      {star}
                    </Text>
                    <View
                      style={{
                        flex: 1,
                        height: 6,
                        borderRadius: 3,
                        backgroundColor: colors.border,
                        overflow: 'hidden',
                      }}
                    >
                      <View
                        style={{
                          height: 6,
                          width: `${pct}%`,
                          borderRadius: 3,
                          backgroundColor: colors.warning,
                        }}
                      />
                    </View>
                  </Row>
                );
              })}
            </View>
          </Card>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8 }}
          >
            {filterChips.map((item) => (
              <Chip
                key={item.key}
                label={item.label}
                selected={filter === item.key}
                onPress={() => setFilter(item.key)}
              />
            ))}
          </ScrollView>

          {filtered.length === 0 ? (
            <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 28 }}>
              <Star size={28} color={colors.textTertiary} />
              <Text variant="bodySMedium">Không có đánh giá phù hợp</Text>
              <Text variant="caption" color={colors.textSecondary} center>
                {filter === 'unreplied'
                  ? 'Tuyệt vời! Bạn đã phản hồi tất cả đánh giá của khách.'
                  : 'Đánh giá mới từ khách hàng sẽ xuất hiện tại đây.'}
              </Text>
            </Card>
          ) : (
            <View style={{ gap: 12 }}>
              {filtered.map((review) => {
                const avatar = imageUrl(review.buyer?.avatar);
                return (
                  <View key={review._id} style={{ gap: 10 }}>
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
                        <StarsRow rating={review.rating} size={14} />
                      </Row>

                      {review.comment ? (
                        <Text variant="bodyS">{review.comment}</Text>
                      ) : null}

                      {review.reply ? (
                        <View
                          style={{
                            backgroundColor: colors.bg,
                            borderRadius: radius.md,
                            padding: 10,
                            gap: 4,
                          }}
                        >
                          <Text variant="captionMedium" color={colors.primary700}>
                            Phản hồi của cửa hàng
                          </Text>
                          <Text variant="bodyS" color={colors.textSecondary}>
                            {review.reply}
                          </Text>
                        </View>
                      ) : null}
                    </Card>

                    {!review.reply ? (
                      <Pressable
                        onPress={() =>
                          router.push({
                            pathname: '/store/review-reply',
                            params: { id: review._id },
                          })
                        }
                        style={({ pressed }) => ({
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 6,
                          paddingHorizontal: 2,
                          opacity: pressed ? 0.65 : 1,
                        })}
                      >
                        <MessageCircle size={17} color={colors.primary500} strokeWidth={2} />
                        <Text variant="bodySMedium" color={colors.primary500}>
                          Phản hồi đánh giá này
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                );
              })}
            </View>
          )}
        </>
      ) : null}
    </Screen>
  );
}

