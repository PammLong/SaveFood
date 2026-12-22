import { useMemo, useState } from 'react';
import { Alert, Image, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Bell, ChevronDown, Heart, Leaf, MapPin, Search, ShoppingBag, ShoppingCart, SlidersHorizontal, Star, Store as StoreIcon } from 'lucide-react-native';
import { api, errorMessage, imageUrl } from '@/api/client';
import type { Bag, Store } from '@/api/types';
import { Button, Card, Chip, Input, Loading, Row, Screen, Text } from '@/components/ui';
import { FavoriteStoreButton } from '@/components/buyer/FavoriteStoreButton';
import { useAuth } from '@/context/auth';
import { useCart } from '@/context/cart';
import { useExplore } from '@/context/explore';
import { useLocation } from '@/context/location';
import { colors, radius } from '@/theme';
import { km, money, num, percentOff } from '@/utils/format';
import { isStoreOpenNow } from '@/utils/store';

function BagCard({ bag, onAdd, onOpen, isFavorite, onToggleFavorite }: { bag: Bag; onAdd: () => void; onOpen: () => void; isFavorite: boolean; onToggleFavorite: () => void }) {
  const discount = percentOff(bag.price, bag.originalPrice);
  return (
    <Card style={{ width: 240, padding: 0, gap: 0, overflow: 'hidden' }}>
      <View style={{ height: 130, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center' }}>
        <Pressable onPress={onOpen} style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' }}>
          {bag.image ? (
            <Image source={{ uri: imageUrl(bag.image) }} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
          ) : (
            <View style={{ alignItems: 'center', gap: 6 }}>
              <ShoppingBag size={24} color={colors.primary500} />
              <Text variant="caption" color={colors.primary700}>Ảnh: {bag.category ?? 'túi bất ngờ'}</Text>
            </View>
          )}
        </Pressable>
        <View pointerEvents="none" style={{ position: 'absolute', top: 10, left: 10, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill, backgroundColor: colors.accent500 }}>
          <Text variant="captionMedium" color={colors.onPrimary}>Còn {bag.quantity} túi</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isFavorite ? 'Bỏ túi khỏi yêu thích' : 'Yêu thích túi'}
          onPress={onToggleFavorite}
          style={{ position: 'absolute', top: 8, right: 8, width: 34, height: 34, borderRadius: 17, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}
        >
          <Heart size={18} color={isFavorite ? colors.error : colors.textSecondary} fill={isFavorite ? colors.error : 'transparent'} />
        </Pressable>
      </View>
      <View style={{ padding: 12, gap: 6 }}>
        <Row between gap={6}>
          <Text variant="caption" color={colors.textSecondary} numberOfLines={1} style={{ flex: 1 }}>
            {bag.store?.name ?? 'Cửa hàng gần bạn'}
          </Text>
          <Row gap={3}>
            <Star size={12} color={colors.accent500} fill={colors.accent500} />
            <Text variant="caption">4.8</Text>
          </Row>
        </Row>
        <Text variant="bodySMedium" numberOfLines={1} onPress={onOpen}>{bag.title}</Text>
        <Row gap={4}>
          <MapPin size={14} color={colors.textSecondary} />
          <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>
            Nhận hôm nay {bag.pickupStart ?? '19:00'} – {bag.pickupEnd ?? '21:00'}
          </Text>
        </Row>
        <Row between>
          <View style={{ gap: 1 }}>
            <Text variant="h3" color={colors.primary500}>{money(bag.price)}</Text>
            {bag.originalPrice ? (
              <Text variant="caption" color={colors.textTertiary} style={{ textDecorationLine: 'line-through' }}>
                {money(bag.originalPrice)}
              </Text>
            ) : null}
          </View>
          <Button label="Thêm" size="S" full={false} onPress={onAdd} />
        </Row>
        {discount > 0 ? <Text variant="caption" color={colors.accent500}>Tiết kiệm {discount}%</Text> : null}
      </View>
    </Card>
  );
}

function StoreCard({ store }: { store: Store }) {
  return (
    <Card style={{ width: 248, gap: 8 }}>
      <Row gap={10}>
        <View style={{ width: 42, height: 42, borderRadius: radius.md, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center' }}>
          <StoreIcon size={21} color={colors.primary500} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="bodySMedium" numberOfLines={1} onPress={() => router.push({ pathname: '/buyer/store-detail', params: { id: store._id } })}>{store.name}</Text>
          <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>{store.category ?? 'Cửa hàng đối tác'}</Text>
        </View>
      </Row>
      <Row between>
        <Row gap={4}>
          <Star size={14} color={colors.accent500} fill={colors.accent500} />
          <Text variant="captionMedium">{(store.rating ?? 0).toFixed(1)}</Text>
        </Row>
        <Text variant="caption" color={colors.textSecondary}>{km(store.distance)}</Text>
        <Text variant="caption" color={colors.primary700}>{store.bagsLeft ?? 0} túi</Text>
      </Row>
      {store.address ? <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>{store.address}</Text> : null}
      <Row between>
        <Text variant="captionMedium" color={colors.primary500}>Xem cửa hàng</Text>
        <FavoriteStoreButton storeId={store._id} />
      </Row>
    </Card>
  );
}

export default function BuyerHome() {
  const { user } = useAuth();
  const { location } = useLocation();
  const { add, count } = useCart();
  const { filters, setFilters, favoriteBagIds, toggleFavoriteBag } = useExplore();
  const [category, setCategory] = useState('Tất cả');
  const params = { lat: location.lat, lng: location.lng };

  const bagsQuery = useQuery({
    queryKey: ['bags', params.lat, params.lng, filters],
    queryFn: async () => (await api.get<Bag[]>('/bags', {
      params: {
        ...params,
        sort: 'near',
        category: filters.category,
        maxDistance: filters.radiusKm,
        maxPrice: filters.maxPrice === 30000 || filters.maxPrice === 50000 ? filters.maxPrice : undefined,
        includeSoldOut: filters.availableOnly ? undefined : 'true',
      },
    })).data,
  });
  const storesQuery = useQuery({
    queryKey: ['stores', params.lat, params.lng, filters],
    queryFn: async () => (await api.get<Store[]>('/stores', { params })).data,
  });

  const categories = useMemo(
    () => ['Tất cả', ...new Set((bagsQuery.data ?? []).map((bag) => bag.category).filter((value): value is string => !!value))],
    [bagsQuery.data],
  );
  const filteredBags = useMemo(() => {
    return (bagsQuery.data ?? []).filter((bag) => {
      return category === 'Tất cả' || bag.category === category;
    }).filter((bag) => {
      if (filters.availableOnly && bag.quantity <= 0) return false;
      if (filters.maxPrice === 50000 && bag.price < 30000) return false;
      if (filters.maxPrice === 1000000 && bag.price <= 50000) return false;
      if (filters.openNow && !isStoreOpenNow(bag.store)) return false;
      if (filters.pickupWindow === 'any') return true;
      const hour = Number((bag.pickupStart ?? '19:00').split(':')[0]);
      if (filters.pickupWindow === 'morning') return hour < 11;
      if (filters.pickupWindow === 'noon') return hour >= 11 && hour < 14;
      if (filters.pickupWindow === 'afternoon') return hour >= 14 && hour < 18;
      return hour >= 18;
    });
  }, [bagsQuery.data, category, filters]);
  const filteredStores = useMemo(() => (storesQuery.data ?? []).filter((store) => {
    if (store.distance !== undefined && store.distance > filters.radiusKm) return false;
    if (filters.availableOnly && (store.bagsLeft ?? 0) <= 0) return false;
    if (filters.maxPrice === 30000 && store.minPrice && store.minPrice > 30000) return false;
    if (filters.maxPrice === 50000 && store.minPrice && store.minPrice > 50000) return false;
    if (filters.maxPrice === 1000000 && store.minPrice && store.minPrice <= 50000) return false;
    if (filters.openNow && !isStoreOpenNow(store)) return false;
    if (filters.openNow) {
      const day = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][new Date().getDay()];
      if (!store.openingHours?.[day]?.open) return false;
    }
    return true;
  }), [storesQuery.data, filters]);

  const refreshing = bagsQuery.isRefetching || storesQuery.isRefetching;
  const refresh = () => Promise.all([bagsQuery.refetch(), storesQuery.refetch()]);
  const addBag = (bag: Bag) => {
    const result = add(bag);
    Alert.alert(
      result === 'replaced' ? 'Đã cập nhật giỏ hàng' : 'Đã thêm vào giỏ',
      result === 'replaced'
        ? 'Giỏ hàng chỉ chứa sản phẩm từ một cửa hàng. Sản phẩm từ cửa hàng trước đã được thay thế.'
        : `${bag.title} đã được thêm vào giỏ hàng.`,
    );
  };

  return (
    <Screen
      scroll
      contentStyle={{ paddingTop: 16, paddingBottom: 24, gap: 20 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={refresh}
          tintColor={colors.primary500}
          colors={[colors.primary500]}
        />
      }
    >
      <Row between>
        <View style={{ gap: 2 }}>
          <Text variant="caption" color={colors.textSecondary}>Vị trí của bạn</Text>
          <Row gap={5}>
            <MapPin size={17} color={colors.primary500} />
            <Text variant="bodySMedium">{location.label}</Text>
            <ChevronDown size={16} color={colors.text} />
          </Row>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Mở giỏ hàng, ${count} túi`}
            onPress={() => router.push('/buyer/cart')}
            style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}
          >
            <ShoppingCart size={20} color={colors.text} />
            {count > 0 ? (
              <View style={{ position: 'absolute', top: -3, right: -3, minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 9, backgroundColor: colors.primary500, alignItems: 'center', justifyContent: 'center' }}>
                <Text variant="captionMedium" color={colors.onPrimary} style={{ fontSize: 10, lineHeight: 14 }}>{count > 99 ? '99+' : count}</Text>
              </View>
            ) : null}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Mở thông báo"
            onPress={() => router.push('/buyer/notifications')}
            style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}
          >
            <Bell size={20} color={colors.text} />
          </Pressable>
        </View>
      </Row>

      <Text variant="h2">Hôm nay giải cứu món gì{user?.name ? `, ${user.name.split(' ').slice(-1)[0]}` : ''}?</Text>

      <Row gap={10}>
        <Pressable style={{ flex: 1 }} onPress={() => router.push('/buyer/search')}>
          <Input
            placeholder="Tìm cửa hàng, món ăn..."
            editable={false}
            autoCapitalize="none"
            left={<Search size={20} color={colors.textTertiary} />}
          />
        </Pressable>
        <Pressable onPress={() => router.push('/buyer/filters')} style={{ width: 48, height: 48, borderRadius: radius.md, backgroundColor: colors.primary500, alignItems: 'center', justifyContent: 'center' }}>
          <SlidersHorizontal size={21} color={colors.onPrimary} />
        </Pressable>
      </Row>

      <Card style={{ gap: 4, padding: 16, backgroundColor: colors.primary500, borderColor: colors.primary500 }}>
        <Row between gap={10}>
          <View style={{ flex: 1, gap: 3 }}>
            <Text variant="caption" color={colors.onPrimary}>Tác động xanh của bạn</Text>
            <Text variant="h3" color={colors.onPrimary}>{num(user?.impact?.kgSaved)} kg đã được cứu</Text>
            <Text variant="caption" color={colors.onPrimary}>≈ {num(user?.impact?.co2)} kg CO₂ được giảm · Xem chi tiết</Text>
          </View>
          <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
            <Leaf size={22} color={colors.primary500} />
          </View>
        </Row>
      </Card>

      {categories.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {categories.map((item) => (
            <Chip
              key={item}
              label={item}
              selected={category === item}
              onPress={() => {
                setCategory(item);
                if (item === 'Tất cả') setFilters({ ...filters, category: undefined });
                else {
                  setFilters({ ...filters, category: item });
                  router.push({ pathname: '/buyer/categories', params: { category: item } });
                }
              }}
            />
          ))}
        </ScrollView>
      ) : null}

      <View style={{ gap: 12 }}>
        <Row between>
          <Text variant="h3">Sắp hết giờ gần bạn</Text>
          <Text variant="caption" color={colors.primary700}>{filteredBags.length} túi</Text>
        </Row>
        {bagsQuery.isLoading ? <Loading style={{ minHeight: 180 }} /> : null}
        {bagsQuery.isError ? (
          <Card style={{ alignItems: 'center', gap: 10 }}>
            <Text variant="bodyS" color={colors.error} center>{errorMessage(bagsQuery.error)}</Text>
            <Button label="Thử lại" size="S" variant="secondary" onPress={() => bagsQuery.refetch()} />
          </Card>
        ) : null}
        {bagsQuery.data && filteredBags.length === 0 ? (
          <Card style={{ alignItems: 'center', gap: 6, paddingVertical: 24 }}>
            <Text variant="bodySMedium">Chưa tìm thấy túi phù hợp</Text>
            <Text variant="caption" color={colors.textSecondary} center>Thử đổi từ khóa hoặc danh mục nhé.</Text>
          </Card>
        ) : null}
        {filteredBags.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingBottom: 4 }}>
            {filteredBags.map((bag) => (
              <BagCard
                key={bag._id}
                bag={bag}
                onAdd={() => addBag(bag)}
                onOpen={() => router.push({ pathname: '/buyer/bag-detail', params: { id: bag._id } })}
                isFavorite={favoriteBagIds.includes(bag._id)}
                onToggleFavorite={() => toggleFavoriteBag(bag._id)}
              />
            ))}
          </ScrollView>
        ) : null}
      </View>

      <View style={{ gap: 12 }}>
        <Row between>
          <Text variant="h3">Cửa hàng gần bạn</Text>
          <Text variant="caption" color={colors.textSecondary}>{filteredStores.length} cửa hàng</Text>
        </Row>
        {storesQuery.isError ? <Text variant="caption" color={colors.error}>{errorMessage(storesQuery.error)}</Text> : null}
        {storesQuery.isLoading ? <Loading style={{ minHeight: 100 }} /> : null}
        {storesQuery.data && filteredStores.length === 0 ? (
          <Card style={{ alignItems: 'center', paddingVertical: 20 }}>
            <Text variant="bodyS" color={colors.textSecondary}>Chưa có cửa hàng nào gần bạn.</Text>
          </Card>
        ) : null}
        {storesQuery.data && filteredStores.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
            {filteredStores.slice(0, 8).map((store) => <StoreCard key={store._id} store={store} />)}
          </ScrollView>
        ) : null}
      </View>
    </Screen>
  );
}
