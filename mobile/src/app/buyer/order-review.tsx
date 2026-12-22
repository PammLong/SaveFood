import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { Camera, Star, Store as StoreIcon } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { Order } from '@/api/types';
import { Button, Card, Checkbox, Chip, Input, Loading, Row, Screen, Text, TopAppBar } from '@/components/ui';
import { colors, radius } from '@/theme';

const TAGS = ['Đồ ăn ngon', 'Giá tốt', 'Đóng gói cẩn thận', 'Nhận hàng thuận tiện', 'Thân thiện'];

export default function OrderReview() {
  const { orderId } = useLocalSearchParams<{ orderId?: string }>();
  const id = typeof orderId === 'string' ? orderId : '';
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(5);
  const [tags, setTags] = useState<string[]>([]);
  const [comment, setComment] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [photoUri, setPhotoUri] = useState<string>();
  const orderQuery = useQuery({
    queryKey: ['buyer-order', id],
    queryFn: async () => (await api.get<Order>(`/orders/${id}`)).data,
    enabled: !!id,
  });
  const reviewMutation = useMutation({
    mutationFn: async () => (await api.post(`/orders/${id}/review`, { rating, tags, comment: comment.trim() })).data,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['buyer-orders'] }),
        queryClient.invalidateQueries({ queryKey: ['buyer-order', id] }),
        queryClient.invalidateQueries({ queryKey: ['buyer-store-reviews', orderQuery.data?.store?._id] }),
        queryClient.invalidateQueries({ queryKey: ['buyer-store-detail'] }),
        queryClient.invalidateQueries({ queryKey: ['buyer-impact'] }),
      ]);
      router.replace({ pathname: '/buyer/order-detail', params: { orderId: id } });
    },
  });

  const addPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (!result.canceled) setPhotoUri(result.assets[0]?.uri);
  };

  const toggleTag = (tag: string) => {
    setTags((current) => current.includes(tag) ? current.filter((value) => value !== tag) : [...current, tag]);
  };

  return (
    <Screen
      scroll
      header={<TopAppBar title="Đánh giá đơn hàng" onBack={() => router.back()} />}
      contentStyle={{ paddingTop: 8, paddingBottom: 24, gap: 16 }}
      footer={orderQuery.data ? (
        <View style={{ borderTopWidth: 1, borderTopColor: colors.border, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8, backgroundColor: colors.bg }}>
          <Button label="Gửi đánh giá" loading={reviewMutation.isPending} disabled={rating < 1 || orderQuery.data.reviewed} onPress={() => reviewMutation.mutate()} />
        </View>
      ) : undefined}
    >
      {orderQuery.isLoading ? <Loading style={{ minHeight: 220 }} /> : null}
      {orderQuery.isError ? <Text color={colors.error} center>{errorMessage(orderQuery.error)}</Text> : null}
      {orderQuery.data ? (
        <>
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ width: 44, height: 44, borderRadius: radius.md, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center' }}>
              <StoreIcon size={22} color={colors.primary500} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="bodySMedium">{orderQuery.data.store?.name ?? 'Cửa hàng'}</Text>
              <Text variant="caption" color={colors.textSecondary}>{orderQuery.data.bag?.title ?? 'Túi bất ngờ'} · #{orderQuery.data.code}</Text>
            </View>
          </Card>

          <Card style={{ alignItems: 'center', gap: 10 }}>
            <Text variant="h3">Bạn hài lòng với túi hàng chứ?</Text>
            <Row gap={10}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Pressable key={star} accessibilityRole="button" accessibilityLabel={`${star} sao`} onPress={() => setRating(star)} hitSlop={6}>
                  <Star size={34} color={star <= rating ? colors.accent500 : colors.border} fill={star <= rating ? colors.accent500 : 'transparent'} />
                </Pressable>
              ))}
            </Row>
            <Text variant="caption" color={colors.textSecondary}>{rating === 5 ? 'Tuyệt vời!' : `Bạn chọn ${rating} sao`}</Text>
          </Card>

          <View style={{ gap: 10 }}>
            <Text variant="h3">Điều bạn yêu thích</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {TAGS.map((tag) => <Chip key={tag} label={tag} selected={tags.includes(tag)} onPress={() => toggleTag(tag)} />)}
            </View>
          </View>
          <Input label="Chia sẻ trải nghiệm" value={comment} onChangeText={setComment} placeholder="Món ăn, chất lượng hoặc trải nghiệm nhận túi..." multiline />

          <Card style={{ gap: 10 }}>
            <Text variant="bodySMedium">Ảnh minh chứng</Text>
            <Pressable onPress={() => void addPhoto()} style={{ minHeight: 94, borderRadius: radius.md, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.border, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              {photoUri ? (
                <Image source={{ uri: photoUri }} style={{ width: '100%', height: 150, resizeMode: 'cover' }} />
              ) : (
                <View style={{ alignItems: 'center', gap: 6 }}>
                  <Camera size={24} color={colors.primary500} />
                  <Text variant="caption" color={colors.textSecondary}>Thêm ảnh từ thiết bị</Text>
                </View>
              )}
            </Pressable>
            <Text variant="caption" color={colors.textTertiary}>Ảnh chỉ xem trước trên thiết bị; máy chủ hiện chưa hỗ trợ tải ảnh lên.</Text>
          </Card>
          <Pressable onPress={() => setAnonymous((value) => !value)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Checkbox checked={anonymous} />
            <Text variant="bodyS">Ẩn tên của tôi trong đánh giá</Text>
          </Pressable>
          <Text variant="caption" color={colors.textTertiary}>Tùy chọn ẩn danh chỉ lưu trong phiên vì API hiện chưa hỗ trợ.</Text>
          {reviewMutation.isError ? <Text variant="caption" color={colors.error}>{errorMessage(reviewMutation.error)}</Text> : null}
          {orderQuery.data.reviewed ? <Text variant="caption" color={colors.primary700} center>Đơn hàng này đã được đánh giá trước đó.</Text> : null}
        </>
      ) : null}
    </Screen>
  );
}
