import { Image, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Clock3, Heart, MapPin, ShoppingBag, Star } from 'lucide-react-native';
import { api, errorMessage, imageUrl } from '@/api/client';
import type { Bag } from '@/api/types';
import { Button, Card, IconButton, Loading, Row, Screen, Text } from '@/components/ui';
import { useCart } from '@/context/cart';
import { useExplore } from '@/context/explore';
import { useLocation } from '@/context/location';
import { colors, radius } from '@/theme';
import { km, money, percentOff } from '@/utils/format';

export default function BuyerBagDetail() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { location } = useLocation();
  const { add } = useCart();
  const { favoriteBagIds, toggleFavoriteBag } = useExplore();
  const bagQuery = useQuery({
    queryKey: ['buyer-bag-detail', id, location.lat, location.lng],
    enabled: !!id,
    queryFn: async () => (await api.get<Bag>(`/bags/${id}`, { params: { lat: location.lat, lng: location.lng } })).data,
  });
  const bag = bagQuery.data;
  const favorite = !!bag && favoriteBagIds.includes(bag._id);
  const discount = bag ? percentOff(bag.price, bag.originalPrice) : 0;
  const orderNow = () => {
    if (!bag) return;
    add(bag);
    router.push('/buyer/cart');
  };

  return (
    <Screen
      padded={false}
      contentStyle={{ paddingBottom: 16 }}
      footer={bag ? (
        <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 8, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border }}>
          {bag.originalPrice ? <Text variant="caption" color={colors.textTertiary} style={{ textDecorationLine: 'line-through', marginLeft: 8 }}>{money(bag.originalPrice)}</Text> : null}
          <Row gap={12}>
            <View style={{ flex: 1, justifyContent: 'center' }}>
              <Text variant="h3" color={colors.primary500}>{money(bag.price)}</Text>
              {discount ? <Text variant="caption" color={colors.accent500}>Tiết kiệm {discount}%</Text> : null}
            </View>
            <Button label="Đặt túi ngay" onPress={orderNow} disabled={bag.quantity <= 0 || bag.status !== 'active'} style={{ flex: 1.4 }} />
          </Row>
        </View>
      ) : undefined}
    >
      <View style={{ height: 300, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        {bag?.image ? <Image source={{ uri: imageUrl(bag.image) }} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : <ShoppingBag size={56} color={colors.primary500} />}
        <View style={{ position: 'absolute', top: 8, left: 12, right: 12 }}>
          <Row between>
            <IconButton icon={ArrowLeft} onPress={() => router.back()} bg={colors.surface} />
            {bag ? (
              <Pressable onPress={() => toggleFavoriteBag(bag._id)} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
                <Heart size={20} color={favorite ? colors.error : colors.text} fill={favorite ? colors.error : 'transparent'} />
              </Pressable>
            ) : null}
          </Row>
        </View>
        {bag ? <View style={{ position: 'absolute', left: 14, bottom: 12, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.accent500 }}><Text variant="captionMedium" color={colors.onPrimary}>Còn {bag.quantity} túi · Sắp hết</Text></View> : null}
      </View>
      <View style={{ paddingHorizontal: 20, paddingTop: 18, gap: 18 }}>
        {bagQuery.isLoading ? <Loading style={{ minHeight: 160 }} /> : null}
        {bagQuery.isError ? (
          <Card style={{ alignItems: 'center', gap: 10 }}>
            <Text variant="bodyS" color={colors.error} center>{errorMessage(bagQuery.error)}</Text>
            <Button label="Thử lại" size="S" variant="secondary" onPress={() => bagQuery.refetch()} />
          </Card>
        ) : null}
        {bag ? (
          <>
            <View style={{ gap: 8 }}>
              <Text variant="caption" color={colors.textSecondary}>{bag.store?.name ?? 'Cửa hàng gần bạn'} · {km(bag.distance)}</Text>
              <Text variant="h1">{bag.title}</Text>
              <Row gap={5}><Star size={15} color={colors.accent500} fill={colors.accent500} /><Text variant="captionMedium">{(bag.store?.rating ?? 0).toFixed(1)}</Text><Text variant="caption" color={colors.textSecondary}>· {bag.store?.reviewCount ?? 0} đánh giá</Text></Row>
            </View>
            <Card style={{ backgroundColor: colors.primary50, borderColor: colors.primary50, gap: 6 }}>
              <Row gap={8}><Clock3 size={18} color={colors.primary500} /><Text variant="bodySMedium" color={colors.primary700}>Nhận hôm nay</Text></Row>
              <Text variant="h3" color={colors.primary700}>{bag.pickupStart ?? '19:00'} – {bag.pickupEnd ?? '21:00'}</Text>
            </Card>
            <View style={{ gap: 8 }}>
              <Text variant="h3">Trong túi có gì?</Text>
              <Text variant="bodyS" color={colors.textSecondary}>{bag.description ?? 'Mỗi túi gồm các món ngon trong ngày, được cửa hàng tuyển chọn để bạn thưởng thức và cùng giảm lãng phí thực phẩm.'}</Text>
              {bag.contents?.length ? <View style={{ gap: 5 }}>{bag.contents.map((item) => <Text key={item} variant="bodyS" color={colors.textSecondary}>• {item}</Text>)}</View> : null}
              {bag.category ? <Text variant="caption" color={colors.textSecondary}>Danh mục: {bag.category}</Text> : null}
            </View>
            <View style={{ gap: 8 }}>
              <Text variant="h3">Địa điểm nhận</Text>
              <Card style={{ padding: 0, overflow: 'hidden' }}>
                <View style={{ height: 120, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center' }}>
                  <MapPin size={30} color={colors.primary500} />
                  <Text variant="caption" color={colors.primary700}>Bản đồ điểm nhận</Text>
                </View>
                <Row gap={8} style={{ padding: 12 }}>
                  <MapPin size={18} color={colors.primary500} />
                  <Text variant="bodyS" style={{ flex: 1 }}>{bag.store?.address ?? 'Địa chỉ cửa hàng'}</Text>
                </Row>
              </Card>
            </View>
          </>
        ) : null}
      </View>
    </Screen>
  );
}
