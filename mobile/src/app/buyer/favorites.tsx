import { useState } from 'react';
import { Alert, Image, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Heart, ShoppingBag, Star, Store as StoreIcon } from 'lucide-react-native';
import { api, errorMessage, imageUrl } from '@/api/client';
import type { Bag, Store } from '@/api/types';
import { Button, Card, Chip, IconButton, Loading, Row, Screen, Text, Toggle, TopAppBar } from '@/components/ui';
import { FavoriteStoreButton } from '@/components/buyer/FavoriteStoreButton';
import { useExplore } from '@/context/explore';
import { useLocation } from '@/context/location';
import { colors, radius } from '@/theme';
import { km, money } from '@/utils/format';

type FavoriteTab = 'stores' | 'bags';

export default function BuyerFavorites() {
  const [tab, setTab] = useState<FavoriteTab>('stores');
  const { location } = useLocation();
  const { favoriteBagIds, toggleFavoriteBag, bagAlertsEnabled, setBagAlertsEnabled } = useExplore();
  const storesQuery = useQuery({
    queryKey: ['buyer-favorites', location.lat, location.lng],
    queryFn: async () => {
      const [favoritesResponse, storesResponse] = await Promise.all([
        api.get<Store[]>('/users/me/favorites'),
        api.get<Store[]>('/stores', { params: { lat: location.lat, lng: location.lng } }),
      ]);
      const storesById = new Map(storesResponse.data.map((store) => [store._id, store]));
      return favoritesResponse.data.map((favorite) => storesById.get(favorite._id) ?? favorite);
    },
  });
  const bagsQuery = useQuery({
    queryKey: ['buyer-favorite-bags', favoriteBagIds, location.lat, location.lng],
    enabled: tab === 'bags',
    queryFn: async () => (await api.get<Bag[]>('/bags', { params: { lat: location.lat, lng: location.lng } })).data.filter((bag) => favoriteBagIds.includes(bag._id)),
  });
  const refresh = () => Promise.all([storesQuery.refetch(), bagsQuery.refetch()]);
  const favoriteStores = storesQuery.data ?? [];
  const favoriteBags = bagsQuery.data ?? [];
  const isLoading = tab === 'stores' ? storesQuery.isLoading : bagsQuery.isLoading;
  const isError = tab === 'stores' ? storesQuery.isError : bagsQuery.isError;
  const error = tab === 'stores' ? storesQuery.error : bagsQuery.error;

  return (
    <Screen
      scroll
      contentStyle={{ paddingBottom: 24, gap: 16 }}
      header={<TopAppBar title="Yêu thích" onBack={() => router.back()} />}
      refreshControl={<RefreshControl refreshing={storesQuery.isRefetching || bagsQuery.isRefetching} onRefresh={refresh} tintColor={colors.primary500} colors={[colors.primary500]} />}
    >
      <Row style={{ borderBottomWidth: 1, borderBottomColor: colors.border }}>
        {([
          ['stores', `Cửa hàng (${favoriteStores.length})`],
          ['bags', `Túi bất ngờ (${favoriteBags.length})`],
        ] as const).map(([key, label]) => (
          <View key={key} style={{ flex: 1, borderBottomWidth: tab === key ? 3 : 0, borderBottomColor: colors.primary500 }}>
            <Chip label={label} selected={tab === key} onPress={() => setTab(key)} style={{ justifyContent: 'center', borderWidth: 0, backgroundColor: 'transparent' }} />
          </View>
        ))}
      </Row>
      {tab === 'bags' ? (
        <Card style={{ padding: 12 }}>
          <Row between>
            <View style={{ flex: 1, gap: 3 }}>
              <Text variant="bodySMedium">Báo cho tôi khi có túi mới</Text>
              <Text variant="caption" color={colors.textSecondary}>Nhận nhắc nhở khi cửa hàng yêu thích có túi.</Text>
            </View>
            <Toggle value={bagAlertsEnabled} onChange={setBagAlertsEnabled} />
          </Row>
        </Card>
      ) : null}
      {isLoading ? <Loading style={{ minHeight: 180 }} /> : null}
      {isError ? (
        <Card style={{ alignItems: 'center', gap: 10 }}>
          <Text variant="bodyS" color={colors.error} center>{errorMessage(error)}</Text>
          <Button label="Thử lại" size="S" variant="secondary" onPress={refresh} />
        </Card>
      ) : null}
      {!isLoading && !isError && tab === 'stores' && favoriteStores.length === 0 ? (
        <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 28 }}>
          <Heart size={30} color={colors.primary500} />
          <Text variant="bodySMedium">Chưa có cửa hàng yêu thích</Text>
          <Text variant="caption" color={colors.textSecondary} center>Chạm biểu tượng trái tim ở cửa hàng để lưu lại.</Text>
        </Card>
      ) : null}
      {!isLoading && !isError && tab === 'bags' && favoriteBags.length === 0 ? (
        <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 28 }}>
          <ShoppingBag size={30} color={colors.primary500} />
          <Text variant="bodySMedium">Chưa có túi yêu thích</Text>
          <Text variant="caption" color={colors.textSecondary} center>Lưu túi bất ngờ để dễ dàng tìm lại.</Text>
        </Card>
      ) : null}
      {tab === 'stores' ? favoriteStores.map((store) => (
        <Card key={store._id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 54, height: 54, borderRadius: radius.md, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center' }}><StoreIcon size={24} color={colors.primary500} /></View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text variant="bodySMedium" onPress={() => router.push({ pathname: '/buyer/store-detail', params: { id: store._id } })}>{store.name}</Text>
            <Text variant="caption" color={colors.textSecondary}>{store.category ?? 'Cửa hàng đối tác'} · {km(store.distance)}</Text>
            <Row gap={4}><Star size={13} color={colors.accent500} fill={colors.accent500} /><Text variant="caption">{(store.rating ?? 0).toFixed(1)}</Text><Text variant="caption" color={colors.textSecondary}>· {store.bagsLeft ?? 0} túi</Text></Row>
          </View>
          <FavoriteStoreButton storeId={store._id} />
        </Card>
      )) : favoriteBags.map((bag) => (
        <Card key={bag._id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10 }}>
          <View style={{ width: 72, height: 72, borderRadius: radius.md, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            {bag.image ? <Image source={{ uri: imageUrl(bag.image) }} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : <ShoppingBag color={colors.primary500} />}
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text variant="caption" color={colors.textSecondary}>{bag.store?.name ?? 'Cửa hàng gần bạn'} · Còn {bag.quantity} túi</Text>
            <Text variant="bodySMedium" onPress={() => router.push({ pathname: '/buyer/bag-detail', params: { id: bag._id } })}>{bag.title}</Text>
            <Text variant="h3" color={colors.primary500}>{money(bag.price)}</Text>
          </View>
          <IconButton icon={Heart} color={colors.error} onPress={() => { toggleFavoriteBag(bag._id); Alert.alert('Đã bỏ yêu thích', bag.title); }} />
        </Card>
      ))}
    </Screen>
  );
}
