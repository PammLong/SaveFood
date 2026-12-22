import { useEffect, useState } from 'react';
import { Image, Pressable, RefreshControl, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Leaf, Search, ShoppingBag, Star, Utensils } from 'lucide-react-native';
import { api, errorMessage, imageUrl } from '@/api/client';
import type { Bag } from '@/api/types';
import { Button, Card, Chip, IconButton, Loading, Row, Screen, Text } from '@/components/ui';
import { EmptyResults } from '@/components/buyer/EmptyResults';
import { useExplore } from '@/context/explore';
import { useLocation } from '@/context/location';
import { colors, radius } from '@/theme';
import { km, money } from '@/utils/format';
import { isStoreOpenNow } from '@/utils/store';

const CATEGORIES = [
  { name: 'Bánh mì', icon: ShoppingBag },
  { name: 'Bánh ngọt', icon: ShoppingBag },
  { name: 'Cơm', icon: Utensils },
  { name: 'Rau củ', icon: Leaf },
  { name: 'Đồ chay', icon: Leaf },
];
const SORTS = [
  { label: 'Gần nhất', value: 'near' },
  { label: 'Giá thấp', value: 'cheap' },
  { label: 'Đánh giá cao', value: 'rating' },
] as const;

export default function BuyerCategories() {
  const params = useLocalSearchParams<{ category?: string }>();
  const { location } = useLocation();
  const { filters, setFilters } = useExplore();
  const [category, setCategory] = useState(typeof params.category === 'string' ? params.category : 'Bánh ngọt');
  const activeCategory = filters.category === undefined ? category : filters.category || undefined;
  const [sort, setSort] = useState<'near' | 'cheap' | 'rating'>('near');
  useEffect(() => {
    if (typeof params.category === 'string') setCategory(params.category);
  }, [params.category]);

  const bagsQuery = useQuery({
    queryKey: ['buyer-category-bags', activeCategory, sort, filters.radiusKm, filters.maxPrice, filters.availableOnly, location.lat, location.lng],
    queryFn: async () => (await api.get<Bag[]>('/bags', {
      params: {
        category: activeCategory,
        sort,
        maxDistance: filters.radiusKm,
        maxPrice: filters.maxPrice === 30000 || filters.maxPrice === 50000 ? filters.maxPrice : undefined,
        includeSoldOut: filters.availableOnly ? undefined : 'true',
        lat: location.lat,
        lng: location.lng,
      },
    })).data.filter((bag) => {
      if (filters.maxPrice === 50000 && bag.price < 30000) return false;
      if (filters.maxPrice === 1000000 && bag.price <= 50000) return false;
      return true;
    }),
  });
  const bags = (bagsQuery.data ?? []).filter((bag) => {
    if (filters.availableOnly && bag.quantity <= 0) return false;
    if (filters.openNow && !isStoreOpenNow(bag.store)) return false;
    if (filters.pickupWindow === 'any') return true;
    const hour = Number((bag.pickupStart ?? '19:00').split(':')[0]);
    if (filters.pickupWindow === 'morning') return hour < 11;
    if (filters.pickupWindow === 'noon') return hour >= 11 && hour < 14;
    if (filters.pickupWindow === 'afternoon') return hour >= 14 && hour < 18;
    return hour >= 18;
  });
  const refresh = () => bagsQuery.refetch();
  const expand = () => {
    setFilters({ ...filters, radiusKm: 5, maxPrice: undefined });
  };
  const clear = () => {
    setFilters({ radiusKm: 3, pickupWindow: 'any', availableOnly: true, openNow: false });
  };

  return (
    <Screen
      scroll
      contentStyle={{ paddingTop: 8, paddingBottom: 24, gap: 16 }}
      refreshControl={<RefreshControl refreshing={bagsQuery.isRefetching} onRefresh={refresh} tintColor={colors.primary500} colors={[colors.primary500]} />}
    >
      <Row gap={8}>
        <IconButton icon={ArrowLeft} onPress={() => router.back()} />
        <Pressable onPress={() => router.push('/buyer/search')} style={{ flex: 1 }}>
          <View pointerEvents="none">
            <View style={{ height: 48, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Search size={19} color={colors.textTertiary} />
              <Text variant="bodyS" color={colors.textSecondary}>Tìm cửa hàng, món ăn...</Text>
            </View>
          </View>
        </Pressable>
      </Row>
      <Text variant="h2">{activeCategory ?? category}</Text>
      <View style={{ gap: 9 }}>
        <Text variant="caption" color={colors.textSecondary}>Danh mục</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {CATEGORIES.map((item) => (
            <Chip key={item.name} label={item.name} selected={category === item.name} onPress={() => setCategory(item.name)} />
          ))}
        </View>
      </View>
      <View style={{ gap: 8 }}>
        <Text variant="caption" color={colors.textSecondary}>Sắp xếp</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {SORTS.map((item) => <Chip key={item.value} label={item.label} selected={sort === item.value} onPress={() => setSort(item.value)} />)}
        </View>
      </View>
      <Row between>
        <Text variant="bodySMedium">{bags.length} túi bất ngờ</Text>
        <Pressable onPress={() => router.push('/buyer/filters')}>
          <Text variant="bodySMedium" color={colors.primary500}>Bộ lọc</Text>
        </Pressable>
      </Row>
      {bagsQuery.isLoading ? <Loading style={{ minHeight: 180 }} /> : null}
      {bagsQuery.isError ? (
        <Card style={{ alignItems: 'center', gap: 10 }}>
          <Text variant="bodyS" color={colors.error} center>{errorMessage(bagsQuery.error)}</Text>
          <Button label="Thử lại" size="S" variant="secondary" onPress={refresh} />
        </Card>
      ) : null}
      {!bagsQuery.isLoading && !bagsQuery.isError && bags.length === 0 ? (
        <EmptyResults
          query={category}
          radiusKm={filters.radiusKm}
          onExpand={expand}
          onClear={clear}
        />
      ) : null}
      <View style={{ gap: 12 }}>
        {bags.map((bag) => (
          <Card key={bag._id} onPress={() => router.push({ pathname: '/buyer/bag-detail', params: { id: bag._id } })} style={{ padding: 10, gap: 12, flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ width: 90, height: 90, borderRadius: radius.md, backgroundColor: colors.primary50, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
              {bag.image ? <Image source={{ uri: imageUrl(bag.image) }} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : <ShoppingBag size={24} color={colors.primary500} />}
              <View style={{ position: 'absolute', bottom: 4, left: 4, borderRadius: radius.pill, backgroundColor: colors.accent500, paddingHorizontal: 7, paddingVertical: 3 }}>
                <Text variant="captionMedium" color={colors.onPrimary}>Còn {bag.quantity} túi</Text>
              </View>
            </View>
            <View style={{ flex: 1, gap: 5 }}>
              <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>{bag.store?.name ?? 'Cửa hàng gần bạn'} · {km(bag.distance)}</Text>
              <Text variant="bodySMedium" numberOfLines={1}>{bag.title}</Text>
              <Row gap={5}>
                <Star size={13} color={colors.accent500} fill={colors.accent500} />
                <Text variant="caption">{(bag.store?.rating ?? 0).toFixed(1)}</Text>
                <Text variant="caption" color={colors.textSecondary}>· Nhận {bag.pickupStart ?? '19:00'} – {bag.pickupEnd ?? '21:00'}</Text>
              </Row>
              <Row gap={8} style={{ alignItems: 'baseline' }}>
                <Text variant="h3" color={colors.primary500}>{money(bag.price)}</Text>
                {bag.originalPrice ? <Text variant="caption" color={colors.textTertiary} style={{ textDecorationLine: 'line-through' }}>{money(bag.originalPrice)}</Text> : null}
              </Row>
            </View>
          </Card>
        ))}
      </View>
    </Screen>
  );
}
