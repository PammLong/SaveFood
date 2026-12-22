import { useMemo, useState } from 'react';
import { Platform, Pressable, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Clock3, MapPin, Search, SlidersHorizontal, Star, Store as StoreIcon } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { Store } from '@/api/types';
import { Button, Card, Chip, Loading, Row, Screen, Text } from '@/components/ui';
import { FavoriteStoreButton } from '@/components/buyer/FavoriteStoreButton';
import { useExplore } from '@/context/explore';
import { useLocation } from '@/context/location';
import { colors, radius } from '@/theme';
import { km, money } from '@/utils/format';
import { isStoreOpenNow } from '@/utils/store';

function StoreList({ stores, selectedId, onSelect }: { stores: Store[]; selectedId?: string; onSelect: (id: string) => void }) {
  if (stores.length === 0) {
    return (
      <Card style={{ alignItems: 'center', gap: 6, paddingVertical: 24 }}>
        <Text variant="bodySMedium">Chưa có cửa hàng gần bạn</Text>
        <Text variant="caption" color={colors.textSecondary} center>Hãy thử làm mới hoặc đổi vị trí tìm kiếm.</Text>
      </Card>
    );
  }
  return (
    <View style={{ gap: 10 }}>
      {stores.map((store) => (
        <Card
          key={store._id}
          onPress={() => onSelect(store._id)}
          style={{
            gap: 8,
            borderColor: store._id === selectedId ? colors.primary500 : colors.border,
            backgroundColor: store._id === selectedId ? colors.primary50 : colors.surface,
          }}
        >
          <Row gap={10}>
            <View style={{ width: 42, height: 42, borderRadius: radius.md, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
              <StoreIcon size={21} color={colors.primary500} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="bodySMedium">{store.name}</Text>
              <Text variant="caption" color={colors.textSecondary}>{store.category ?? 'Cửa hàng đối tác'}</Text>
            </View>
            <Row gap={4}>
              <Star size={14} color={colors.accent500} fill={colors.accent500} />
              <Text variant="captionMedium">{(store.rating ?? 0).toFixed(1)}</Text>
            </Row>
          </Row>
          <Row between>
            <Text variant="caption" color={colors.textSecondary} style={{ flex: 1 }} numberOfLines={1}>
              {store.address ?? 'Chưa cập nhật địa chỉ'}
            </Text>
            <Text variant="captionMedium" color={colors.primary700}>{km(store.distance)}</Text>
          </Row>
          <Text variant="caption" color={colors.primary700}>
            {store.bagsLeft ?? 0} túi đang có
          </Text>
          <Text variant="captionMedium" color={colors.primary500} onPress={() => router.push({ pathname: '/buyer/store-detail', params: { id: store._id } })}>
            Xem cửa hàng
          </Text>
        </Card>
      ))}
    </View>
  );
}

function NativeStoreMap({
  stores,
  latitude,
  longitude,
  selectedId,
  onSelect,
  selectedStore,
  onSearch,
  onFilter,
}: {
  stores: Store[];
  latitude: number;
  longitude: number;
  selectedId?: string;
  onSelect: (id: string) => void;
  selectedStore?: Store;
  onSearch: () => void;
  onFilter: () => void;
}) {
  if (Platform.OS === 'web') return null;
  const maps = require('react-native-maps') as typeof import('react-native-maps');
  const MapView = maps.default;
  const Marker = maps.Marker;
  return (
    <View style={{ height: 660, width: '100%', position: 'relative', backgroundColor: colors.primary50 }}>
      <MapView
        style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
        initialRegion={{ latitude, longitude, latitudeDelta: 0.045, longitudeDelta: 0.045 }}
        showsUserLocation
        showsMyLocationButton
      >
        {stores.filter((store) => store.location).map((store) => (
          <Marker
            key={store._id}
            coordinate={{ latitude: store.location!.lat, longitude: store.location!.lng }}
            title={store.name}
            description={store.address}
            pinColor={store._id === selectedId ? colors.accent500 : colors.primary500}
            onPress={() => onSelect(store._id)}
          >
            <View
              style={{
                minWidth: 42,
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: radius.pill,
                backgroundColor: store._id === selectedId ? colors.primary500 : colors.surface,
                borderWidth: 1.5,
                borderColor: colors.primary500,
                alignItems: 'center',
              }}
            >
              <Text variant="captionMedium" color={store._id === selectedId ? colors.onPrimary : colors.primary700}>
                {store.minPrice ? `${Math.round(store.minPrice / 1000)}k` : `${store.bagsLeft ?? 0} túi`}
              </Text>
            </View>
          </Marker>
        ))}
      </MapView>

      <View style={{ position: 'absolute', top: 12, left: 20, right: 20, gap: 10 }}>
        <Row gap={10}>
          <Pressable onPress={onSearch} style={{ flex: 1, height: 48, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Search size={19} color={colors.textTertiary} />
            <Text variant="bodyS" color={colors.textSecondary} numberOfLines={1}>Tìm quanh khu vực của bạn...</Text>
          </Pressable>
          <Pressable onPress={onFilter} style={{ width: 48, height: 48, borderRadius: radius.md, backgroundColor: colors.primary500, alignItems: 'center', justifyContent: 'center' }}>
            <SlidersHorizontal size={21} color={colors.onPrimary} />
          </Pressable>
        </Row>
        <Row gap={8}>
          <Chip label="Đang mở cửa" selected />
          <Chip label="Còn túi" />
          <Chip label="Dưới 50k" />
        </Row>
      </View>

      {selectedStore ? (
        <Card
          style={{
            position: 'absolute',
            left: 20,
            right: 20,
            bottom: 12,
            padding: 12,
            gap: 8,
            borderRadius: radius.lg,
            backgroundColor: colors.surface,
            shadowColor: '#000',
            shadowOpacity: 0.12,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 4 },
            elevation: 5,
          }}
        >
          <Row gap={10}>
            <View style={{ width: 42, height: 42, borderRadius: radius.md, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center' }}>
              <StoreIcon size={20} color={colors.primary500} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Row between gap={4}>
                <Text
                  variant="caption"
                  color={colors.textSecondary}
                  numberOfLines={1}
                  style={{ flex: 1 }}
                  onPress={() => router.push({ pathname: '/buyer/store-detail', params: { id: selectedStore._id } })}
                >
                  {selectedStore.name}
                </Text>
                <Row gap={4}>
                  <Star size={13} color={colors.accent500} fill={colors.accent500} />
                  <Text variant="captionMedium">{(selectedStore.rating ?? 0).toFixed(1)} · {km(selectedStore.distance)}</Text>
                </Row>
              </Row>
              <Text variant="bodySMedium" numberOfLines={1}>{selectedStore.category ?? 'Cửa hàng gần bạn'}</Text>
              <Row gap={4}>
                <Clock3 size={14} color={colors.textSecondary} />
                <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>{selectedStore.address ?? 'Cửa hàng đang mở cửa'}</Text>
              </Row>
            </View>
          </Row>
          <Row between>
            <Text variant="captionMedium" color={colors.accent500}>Còn {selectedStore.bagsLeft ?? 0} túi</Text>
            {selectedStore.minPrice ? <Text variant="h3" color={colors.primary500}>{money(selectedStore.minPrice)}</Text> : null}
          </Row>
          <Row between>
            <Text variant="captionMedium" color={colors.primary500} onPress={() => router.push({ pathname: '/buyer/store-detail', params: { id: selectedStore._id } })}>Xem cửa hàng</Text>
            <FavoriteStoreButton storeId={selectedStore._id} />
          </Row>
        </Card>
      ) : null}
    </View>
  );
}

export default function BuyerMap() {
  const { location } = useLocation();
  const { filters, setFilters } = useExplore();
  const [selectedId, setSelectedId] = useState<string>();
  const storesQuery = useQuery({
    queryKey: ['stores', location.lat, location.lng],
    queryFn: async () => (await api.get<Store[]>('/stores', { params: { lat: location.lat, lng: location.lng } })).data,
  });
  const stores = useMemo(() => (storesQuery.data ?? []).filter((store) => {
    if (store.distance !== undefined && store.distance > filters.radiusKm) return false;
    if (filters.availableOnly && (store.bagsLeft ?? 0) <= 0) return false;
    if (filters.maxPrice === 30000 && store.minPrice && store.minPrice > 30000) return false;
    if (filters.maxPrice === 50000 && store.minPrice && store.minPrice > 50000) return false;
    if (filters.maxPrice === 1000000 && store.minPrice && store.minPrice <= 50000) return false;
    if (filters.openNow && !isStoreOpenNow(store)) return false;
    return true;
  }), [storesQuery.data, filters]);
  const selectedStore = stores.find((store) => store._id === selectedId) ?? stores[0];
  const refresh = () => storesQuery.refetch();
  const openFilters = () => router.push('/buyer/filters');
  const openSearch = () => router.push('/buyer/search');

  return (
    <Screen
      scroll
      padded={Platform.OS === 'web'}
      contentStyle={{ paddingTop: Platform.OS === 'web' ? 16 : 0, paddingBottom: 24, gap: 16 }}
      refreshControl={
        <RefreshControl
          refreshing={storesQuery.isRefetching}
          onRefresh={refresh}
          tintColor={colors.primary500}
          colors={[colors.primary500]}
        />
      }
    >
      {storesQuery.isLoading ? <Loading style={{ minHeight: 180 }} /> : null}
      {storesQuery.isError ? (
        <Card style={{ alignItems: 'center', gap: 12 }}>
          <Text variant="bodyS" color={colors.error} center>{errorMessage(storesQuery.error)}</Text>
          <Button label="Thử lại" size="S" variant="secondary" onPress={refresh} />
        </Card>
      ) : null}

      {storesQuery.data ? (
        Platform.OS === 'web' ? (
          <View style={{ gap: 16 }}>
            <View style={{ gap: 4 }}>
              <Text variant="h1">Bản đồ cửa hàng</Text>
              <Row gap={6}>
                <MapPin size={16} color={colors.primary500} />
                <Text variant="bodyS" color={colors.textSecondary}>{location.label}</Text>
              </Row>
            </View>
            <View style={{ gap: 8 }}>
              <Row gap={10}>
                <Pressable onPress={openSearch} style={{ flex: 1, height: 48, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Search size={19} color={colors.textTertiary} />
                  <Text variant="bodyS" color={colors.textSecondary} numberOfLines={1}>Tìm quanh {location.label}...</Text>
                </Pressable>
                <Pressable onPress={openFilters} style={{ width: 48, height: 48, borderRadius: radius.md, backgroundColor: colors.primary500, alignItems: 'center', justifyContent: 'center' }}>
                  <SlidersHorizontal size={21} color={colors.onPrimary} />
                </Pressable>
              </Row>
              <Row gap={8}>
                <Chip label="Đang mở cửa" selected={filters.openNow} onPress={() => setFilters({ ...filters, openNow: !filters.openNow })} />
                <Chip label="Còn túi" selected={filters.availableOnly} onPress={() => setFilters({ ...filters, availableOnly: !filters.availableOnly })} />
                <Chip label="Dưới 50k" selected={filters.maxPrice === 50000} onPress={() => setFilters({ ...filters, maxPrice: filters.maxPrice === 50000 ? undefined : 50000 })} />
              </Row>
            </View>
            <View style={{ gap: 10 }}>
              <Text variant="h3">Danh sách cửa hàng</Text>
              <StoreList stores={stores} selectedId={selectedId} onSelect={setSelectedId} />
            </View>
          </View>
        ) : (
          <NativeStoreMap
            stores={stores}
            latitude={location.lat}
            longitude={location.lng}
            selectedId={selectedId ?? selectedStore?._id}
            selectedStore={selectedStore}
            onSelect={setSelectedId}
            onSearch={openSearch}
            onFilter={openFilters}
          />
        )
      ) : null}
    </Screen>
  );
}
