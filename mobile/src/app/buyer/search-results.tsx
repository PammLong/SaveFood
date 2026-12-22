import { useEffect, useMemo, useState } from 'react';
import { Alert, Image, Pressable, RefreshControl, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Clock3, Filter, Search, ShoppingBag, Star } from 'lucide-react-native';
import { useQuery } from '@tanstack/react-query';
import { api, errorMessage, imageUrl } from '@/api/client';
import type { Bag, Store } from '@/api/types';
import { Button, Card, Chip, IconButton, Input, Loading, Row, Screen, Text } from '@/components/ui';
import { useLocation } from '@/context/location';
import { useExplore } from '@/context/explore';
import { EmptyResults } from '@/components/buyer/EmptyResults';
import { colors, radius } from '@/theme';
import { km, money } from '@/utils/format';
import { rememberSearch } from '@/utils/searchHistory';
import { isStoreOpenNow } from '@/utils/store';

type SearchTab = 'bags' | 'stores';
type SortOption = 'near' | 'cheap' | 'rating';

const SORT_OPTIONS: { label: string; value: SortOption }[] = [
  { label: 'Gần nhất', value: 'near' },
  { label: 'Giá thấp', value: 'cheap' },
  { label: 'Đánh giá cao', value: 'rating' },
];

function SearchBagCard({ bag }: { bag: Bag }) {
  return (
    <Card onPress={() => router.push({ pathname: '/buyer/bag-detail', params: { id: bag._id } })} style={{ padding: 12, gap: 12, flexDirection: 'row', alignItems: 'center' }}>
      <View style={{ width: 96, height: 96, borderRadius: radius.md, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        {bag.image ? (
          <Image source={{ uri: imageUrl(bag.image) }} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
        ) : (
          <View style={{ alignItems: 'center', gap: 4 }}>
            <ShoppingBag size={22} color={colors.primary500} />
            <Text variant="caption" color={colors.primary700}>Ảnh: {bag.category ?? 'túi'}</Text>
          </View>
        )}
        <View style={{ position: 'absolute', bottom: 5, left: 5, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: colors.accent500 }}>
          <Text variant="captionMedium" color={colors.onPrimary}>Còn {bag.quantity} túi</Text>
        </View>
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Row between gap={4}>
          <Text variant="caption" color={colors.textSecondary} numberOfLines={1} style={{ flex: 1 }}>
            {bag.store?.name ?? 'Cửa hàng gần bạn'}
          </Text>
          <Row gap={3}>
            <Star size={12} color={colors.accent500} fill={colors.accent500} />
            <Text variant="caption">{(bag.store?.rating ?? 0).toFixed(1)}</Text>
          </Row>
        </Row>
        <Text variant="bodySMedium" numberOfLines={1}>{bag.title}</Text>
        <Row gap={4}>
          <Clock3 size={14} color={colors.textSecondary} />
          <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>
            Nhận hôm nay {bag.pickupStart ?? '19:00'} – {bag.pickupEnd ?? '21:00'}
          </Text>
        </Row>
        <Row gap={8} style={{ alignItems: 'baseline' }}>
          <Text variant="h3" color={colors.primary500}>{money(bag.price)}</Text>
          {bag.originalPrice ? (
            <Text variant="caption" color={colors.textTertiary} style={{ textDecorationLine: 'line-through' }}>
              {money(bag.originalPrice)}
            </Text>
          ) : null}
        </Row>
      </View>
    </Card>
  );
}

function SearchStoreCard({ store }: { store: Store }) {
  return (
    <Card onPress={() => router.push({ pathname: '/buyer/store-detail', params: { id: store._id } })} style={{ padding: 12, gap: 12, flexDirection: 'row', alignItems: 'center' }}>
      <View style={{ width: 56, height: 56, borderRadius: radius.md, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center' }}>
        <ShoppingBag size={23} color={colors.primary500} />
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text variant="bodySMedium" numberOfLines={1}>{store.name}</Text>
        <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>
          {store.category ?? 'Cửa hàng đối tác'} · {km(store.distance)}
        </Text>
        <Row gap={5}>
          <Star size={13} color={colors.accent500} fill={colors.accent500} />
          <Text variant="captionMedium">{(store.rating ?? 0).toFixed(1)}</Text>
          <Text variant="caption" color={colors.textSecondary}>· Còn {store.bagsLeft ?? 0} túi</Text>
        </Row>
      </View>
      {store.minPrice ? <Text variant="captionMedium" color={colors.primary700}>{money(store.minPrice)}</Text> : null}
    </Card>
  );
}

export default function BuyerSearchResults() {
  const { location } = useLocation();
  const { filters, setFilters, resetFilters } = useExplore();
  const params = useLocalSearchParams<{ q?: string; category?: string }>();
  const routeQuery = typeof params.q === 'string' ? params.q : '';
  const routeCategory = typeof params.category === 'string' ? params.category : undefined;
  const [searchText, setSearchText] = useState(routeQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(routeQuery.trim());
  const [tab, setTab] = useState<SearchTab>('bags');
  const [sort, setSort] = useState<SortOption>('near');
  const activeCategory = filters.category === undefined ? routeCategory : filters.category || undefined;

  useEffect(() => {
    setSearchText(routeQuery);
    setDebouncedQuery(routeQuery.trim());
  }, [routeQuery, routeCategory]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(searchText.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchText]);

  const hasQuery = debouncedQuery.length > 0;
  const bagsQuery = useQuery({
    queryKey: ['buyer-search-bags', debouncedQuery, activeCategory, sort, filters, location.lat, location.lng],
    enabled: hasQuery,
    queryFn: async () => (
      await api.get<Bag[]>('/bags', {
        params: {
          q: debouncedQuery,
          category: activeCategory,
          sort,
          maxDistance: filters.radiusKm,
          maxPrice: filters.maxPrice === 30000 || filters.maxPrice === 50000 ? filters.maxPrice : undefined,
          includeSoldOut: filters.availableOnly ? undefined : 'true',
          lat: location.lat,
          lng: location.lng,
        },
      })
    ).data.filter((bag) => {
      if (filters.maxPrice === 50000 && bag.price < 30000) return false;
      if (filters.maxPrice === 1000000 && bag.price <= 50000) return false;
      if (filters.openNow && !isStoreOpenNow(bag.store)) return false;
      if (filters.pickupWindow === 'any') return true;
      const hour = Number((bag.pickupStart ?? '19:00').split(':')[0]);
      if (filters.pickupWindow === 'morning') return hour < 11;
      if (filters.pickupWindow === 'noon') return hour >= 11 && hour < 14;
      if (filters.pickupWindow === 'afternoon') return hour >= 14 && hour < 18;
      return hour >= 18;
    }),
  });
  const storesQuery = useQuery({
    queryKey: ['buyer-search-stores', debouncedQuery, activeCategory, filters, location.lat, location.lng],
    enabled: hasQuery,
    queryFn: async () => (
      await api.get<Store[]>('/stores', {
        params: { q: debouncedQuery, category: activeCategory, lat: location.lat, lng: location.lng },
      })
    ).data.filter((store) => {
      if (filters.radiusKm && (store.distance ?? 0) > filters.radiusKm) return false;
      if (filters.availableOnly && (store.bagsLeft ?? 0) <= 0) return false;
      if (filters.maxPrice === 30000 && store.minPrice && store.minPrice > 30000) return false;
      if (filters.maxPrice === 50000 && store.minPrice && store.minPrice > 50000) return false;
      if (filters.maxPrice === 1000000 && store.minPrice && store.minPrice <= 50000) return false;
      if (filters.openNow && !isStoreOpenNow(store)) return false;
      return true;
    }),
  });

  const bags = bagsQuery.data ?? [];
  const stores = useMemo(() => [...(storesQuery.data ?? [])].sort((a, b) => {
    if (sort === 'cheap') return (a.minPrice ?? Infinity) - (b.minPrice ?? Infinity);
    if (sort === 'rating') return (b.rating ?? 0) - (a.rating ?? 0);
    return (a.distance ?? Infinity) - (b.distance ?? Infinity);
  }), [storesQuery.data, sort]);
  const activeDataCount = tab === 'bags' ? bags.length : stores.length;
  const isLoading = tab === 'bags' ? bagsQuery.isLoading : storesQuery.isLoading;
  const activeError = tab === 'bags' ? bagsQuery.error : storesQuery.error;
  const isError = tab === 'bags' ? bagsQuery.isError : storesQuery.isError;
  const refreshing = bagsQuery.isRefetching || storesQuery.isRefetching;
  const refresh = () => Promise.all([bagsQuery.refetch(), storesQuery.refetch()]);

  const submit = async () => {
    const normalized = searchText.trim();
    if (!normalized) return;
    setDebouncedQuery(normalized);
    setFilters({ ...filters, category: undefined });
    try {
      await rememberSearch(normalized);
    } catch (error) {
      Alert.alert('Không thể lưu tìm kiếm', errorMessage(error));
    }
    router.setParams({ q: normalized, category: undefined });
  };

  const widenSearch = () => {
    setFilters({ ...filters, radiusKm: 5, maxPrice: undefined, category: undefined });
    router.setParams({ category: undefined });
  };

  const clearFilters = () => {
    resetFilters();
    router.setParams({ category: undefined });
  };

  return (
    <Screen
      scroll
      contentStyle={{ paddingTop: 8, paddingBottom: 24, gap: 16 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={refresh}
          tintColor={colors.primary500}
          colors={[colors.primary500]}
        />
      }
    >
      <Row gap={8}>
        <IconButton icon={ArrowLeft} onPress={() => router.back()} />
        <View style={{ flex: 1 }}>
          <Input
            value={searchText}
            onChangeText={(value) => {
              setSearchText(value);
              if (routeCategory || filters.category) {
                setFilters({ ...filters, category: undefined });
                router.setParams({ category: undefined });
              }
            }}
            placeholder="Bạn muốn tìm gì hôm nay?"
            autoCapitalize="none"
            returnKeyType="search"
            onSubmitEditing={submit}
            left={<Search size={20} color={colors.textTertiary} />}
          />
        </View>
        <Pressable onPress={() => router.push('/buyer/filters')} style={{ width: 48, height: 48, borderRadius: radius.md, backgroundColor: colors.primary500, alignItems: 'center', justifyContent: 'center' }}>
          <Filter size={21} color={colors.onPrimary} />
        </Pressable>
      </Row>

      <Row style={{ borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <Pressable onPress={() => setTab('bags')} style={{ flex: 1, alignItems: 'center', paddingVertical: 12, borderBottomWidth: tab === 'bags' ? 3 : 0, borderBottomColor: colors.primary500 }}>
          <Text variant="bodySMedium" color={tab === 'bags' ? colors.primary500 : colors.textSecondary}>
            Túi bất ngờ ({bagsQuery.data?.length ?? 0})
          </Text>
        </Pressable>
        <Pressable onPress={() => setTab('stores')} style={{ flex: 1, alignItems: 'center', paddingVertical: 12, borderBottomWidth: tab === 'stores' ? 3 : 0, borderBottomColor: colors.primary500 }}>
          <Text variant="bodySMedium" color={tab === 'stores' ? colors.primary500 : colors.textSecondary}>
            Cửa hàng ({storesQuery.data?.length ?? 0})
          </Text>
        </Pressable>
      </Row>

      <Row gap={8} style={{ flexWrap: 'wrap' }}>
        <Text variant="bodyS" color={colors.textSecondary}>Sắp xếp:</Text>
        {SORT_OPTIONS.map((option) => (
          <Chip
            key={option.value}
            label={option.label}
            selected={sort === option.value}
            onPress={() => setSort(option.value)}
          />
        ))}
      </Row>

      {isLoading ? <Loading style={{ minHeight: 180 }} /> : null}
      {isError ? (
        <Card style={{ gap: 12, alignItems: 'center' }}>
          <Text variant="bodyS" color={colors.error} center>{errorMessage(activeError)}</Text>
          <Button label="Thử lại" size="S" variant="secondary" onPress={refresh} />
        </Card>
      ) : null}

      {hasQuery && !isLoading && !isError && activeDataCount === 0 ? (
        <EmptyResults
          query={debouncedQuery}
          radiusKm={filters.radiusKm}
          itemLabel={tab === 'bags' ? 'túi bất ngờ' : 'cửa hàng'}
          onExpand={widenSearch}
          onClear={clearFilters}
        />
      ) : null}

      {hasQuery && !isLoading && !isError && activeDataCount > 0 ? (
        <View style={{ gap: 12 }}>
          {tab === 'bags'
            ? bags.map((bag) => <SearchBagCard key={bag._id} bag={bag} />)
            : stores.map((store) => <SearchStoreCard key={store._id} store={store} />)}
        </View>
      ) : null}

      {!hasQuery ? (
        <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 24 }}>
          <Text variant="bodySMedium">Nhập từ khóa để xem kết quả</Text>
          <Text variant="caption" color={colors.textSecondary} center>Gõ từ khóa hoặc quay lại tìm kiếm gần đây.</Text>
        </Card>
      ) : null}
    </Screen>
  );
}
