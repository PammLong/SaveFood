import { useState } from 'react';
import { Alert, Image, Pressable, RefreshControl, Share, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Clock3, MapPin, Share2, ShoppingBag, Star } from 'lucide-react-native';
import { api, errorMessage, imageUrl } from '@/api/client';
import type { Bag, Review, Store } from '@/api/types';
import { Button, Card, Chip, IconButton, Loading, Row, Screen, Text } from '@/components/ui';
import { FavoriteStoreButton } from '@/components/buyer/FavoriteStoreButton';
import { useLocation } from '@/context/location';
import { colors, radius } from '@/theme';
import { km, money } from '@/utils/format';

type StoreDetail = Store & { bags?: Bag[]; reviews?: Review[] };
type DetailTab = 'bags' | 'reviews' | 'info';

export default function BuyerStoreDetail() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { location } = useLocation();
  const [tab, setTab] = useState<DetailTab>('bags');
  const storeQuery = useQuery({
    queryKey: ['buyer-store-detail', id, location.lat, location.lng],
    enabled: !!id,
    queryFn: async () => (await api.get<StoreDetail>(`/stores/${id}`, { params: { lat: location.lat, lng: location.lng } })).data,
  });
  const store = storeQuery.data;
  const refresh = () => storeQuery.refetch();
  const share = async () => {
    if (!store) return;
    try {
      await Share.share({ message: `Khám phá ${store.name} trên FoodSave${store.address ? ` — ${store.address}` : ''}` });
    } catch (error) {
      Alert.alert('Không thể chia sẻ cửa hàng', errorMessage(error));
    }
  };

  return (
    <Screen
      scroll
      padded={false}
      contentStyle={{ paddingBottom: 24, gap: 16 }}
      refreshControl={<RefreshControl refreshing={storeQuery.isRefetching} onRefresh={refresh} tintColor={colors.primary500} colors={[colors.primary500]} />}
    >
      <View style={{ height: 230, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        {store?.cover ? <Image source={{ uri: imageUrl(store.cover) }} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : <ShoppingBag size={52} color={colors.primary500} />}
        <View style={{ position: 'absolute', top: 8, left: 12, right: 12 }}>
          <Row between>
            <IconButton icon={ArrowLeft} onPress={() => router.back()} bg={colors.surface} />
            <Row gap={8}>
              {store ? <FavoriteStoreButton storeId={store._id} /> : null}
              <IconButton icon={Share2} onPress={share} bg={colors.surface} />
            </Row>
          </Row>
        </View>
      </View>
      <View style={{ paddingHorizontal: 20, gap: 16 }}>
        {storeQuery.isLoading ? <Loading style={{ minHeight: 160 }} /> : null}
        {storeQuery.isError ? (
          <Card style={{ alignItems: 'center', gap: 10 }}>
            <Text variant="bodyS" color={colors.error} center>{errorMessage(storeQuery.error)}</Text>
            <Button label="Thử lại" size="S" variant="secondary" onPress={refresh} />
          </Card>
        ) : null}
        {store ? (
          <>
            <View style={{ gap: 8 }}>
              <Text variant="h1">{store.name}</Text>
              <Text variant="bodyS" color={colors.textSecondary}>{store.category ?? 'Cửa hàng đối tác'}</Text>
              <Row gap={8} style={{ flexWrap: 'wrap' }}>
                <Row gap={4}><Star size={15} color={colors.accent500} fill={colors.accent500} /><Text variant="captionMedium">{(store.rating ?? 0).toFixed(1)} ({store.reviewCount ?? store.reviews?.length ?? 0})</Text></Row>
                <Text variant="caption" color={colors.textTertiary}>·</Text>
                <Text variant="caption" color={colors.textSecondary}>{km(store.distance)}</Text>
                <Text variant="caption" color={colors.textTertiary}>·</Text>
                <Text variant="caption" color={colors.primary500}>{store.bagsLeft ?? store.bags?.reduce((sum, bag) => sum + bag.quantity, 0) ?? 0} túi còn</Text>
              </Row>
              <Row gap={6}>
                <MapPin size={16} color={colors.textSecondary} />
                <Text variant="bodyS" color={colors.textSecondary} style={{ flex: 1 }}>{store.address ?? 'Chưa cập nhật địa chỉ'}</Text>
              </Row>
              <Row gap={6}>
                <Clock3 size={16} color={colors.textSecondary} />
                <Text variant="bodyS" color={colors.textSecondary}>Mở cửa hôm nay {Object.values(store.openingHours ?? {}).find((hours) => hours.open)?.from ?? '07:00'} – {Object.values(store.openingHours ?? {}).find((hours) => hours.open)?.to ?? '21:00'}</Text>
              </Row>
            </View>
            <Row style={{ borderBottomWidth: 1, borderBottomColor: colors.border }}>
              {([
                ['bags', 'Túi bất ngờ'],
                ['reviews', 'Đánh giá'],
                ['info', 'Thông tin'],
              ] as const).map(([key, label]) => (
                <Pressable key={key} onPress={() => setTab(key)} style={{ flex: 1, alignItems: 'center', paddingVertical: 12, borderBottomWidth: tab === key ? 3 : 0, borderBottomColor: colors.primary500 }}>
                  <Text variant="captionMedium" color={tab === key ? colors.primary500 : colors.textSecondary}>{label}</Text>
                </Pressable>
              ))}
            </Row>
            {tab === 'bags' ? (
              <View style={{ gap: 12 }}>
                {(store.bags ?? []).filter((bag) => bag.quantity > 0 && bag.status === 'active').map((bag) => (
                  <Card key={bag._id} onPress={() => router.push({ pathname: '/buyer/bag-detail', params: { id: bag._id } })} style={{ padding: 10, flexDirection: 'row', gap: 12 }}>
                    <View style={{ width: 76, height: 76, borderRadius: radius.md, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                      {bag.image ? <Image source={{ uri: imageUrl(bag.image) }} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : <ShoppingBag color={colors.primary500} />}
                    </View>
                    <View style={{ flex: 1, gap: 4 }}>
                      <Text variant="caption" color={colors.textSecondary}>Còn {bag.quantity} túi · Nhận {bag.pickupStart ?? '19:00'} – {bag.pickupEnd ?? '21:00'}</Text>
                      <Text variant="bodySMedium">{bag.title}</Text>
                      <Row gap={8} style={{ alignItems: 'baseline' }}>
                        <Text variant="h3" color={colors.primary500}>{money(bag.price)}</Text>
                        {bag.originalPrice ? <Text variant="caption" color={colors.textTertiary} style={{ textDecorationLine: 'line-through' }}>{money(bag.originalPrice)}</Text> : null}
                      </Row>
                    </View>
                  </Card>
                ))}
                {!(store.bags ?? []).some((bag) => bag.quantity > 0 && bag.status === 'active') ? (
                  <Card style={{ alignItems: 'center' }}><Text variant="bodyS" color={colors.textSecondary}>Cửa hàng chưa có túi đang bán.</Text></Card>
                ) : null}
              </View>
            ) : null}
            {tab === 'reviews' ? (
              <View style={{ gap: 10 }}>
                <Card style={{ gap: 8, alignItems: 'center' }}>
                  <Text variant="h1">{(store.rating ?? 0).toFixed(1)}</Text>
                  <Row gap={3}>{[1, 2, 3, 4, 5].map((star) => <Star key={star} size={16} color={colors.accent500} fill={colors.accent500} />)}</Row>
                  <Text variant="caption" color={colors.textSecondary}>{store.reviewCount ?? store.reviews?.length ?? 0} đánh giá</Text>
                </Card>
                {(store.reviews ?? []).slice(0, 3).map((review) => (
                  <Card key={review._id} style={{ gap: 6 }}>
                    <Row between><Text variant="bodySMedium">{review.buyer?.name ?? 'Người mua'}</Text><Text variant="caption" color={colors.textSecondary}>{new Date(review.createdAt).toLocaleDateString('vi-VN')}</Text></Row>
                    <Row gap={3}>{Array.from({ length: review.rating }).map((_, index) => <Star key={index} size={13} color={colors.accent500} fill={colors.accent500} />)}</Row>
                    {review.comment ? <Text variant="bodyS">{review.comment}</Text> : null}
                  </Card>
                ))}
                <Button label="Xem tất cả đánh giá" variant="secondary" onPress={() => router.push({ pathname: '/buyer/reviews', params: { storeId: store._id } })} />
              </View>
            ) : null}
            {tab === 'info' ? (
              <Card style={{ gap: 12 }}>
                <Text variant="h3">Giới thiệu</Text>
                <Text variant="bodyS" color={colors.textSecondary}>{store.description ?? 'Cửa hàng đồng hành cùng FoodSave để giảm lãng phí thực phẩm.'}</Text>
                <Text variant="bodySMedium">Giờ mở cửa</Text>
                {Object.entries(store.openingHours ?? {}).map(([day, hours]) => (
                  <Row key={day} between><Text variant="bodyS">{day}</Text><Text variant="bodyS" color={hours.open ? colors.textSecondary : colors.textTertiary}>{hours.open ? `${hours.from} – ${hours.to}` : 'Đóng cửa'}</Text></Row>
                ))}
                {store.phone ? <Text variant="bodyS" color={colors.primary700}>{store.phone}</Text> : null}
              </Card>
            ) : null}
          </>
        ) : null}
      </View>
    </Screen>
  );
}
