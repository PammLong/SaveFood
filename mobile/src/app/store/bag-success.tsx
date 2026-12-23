import { Image, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Bell, Check, Clock, Image as ImageIcon, Star } from 'lucide-react-native';
import { api, imageUrl } from '@/api/client';
import type { Bag, StoreDashboard } from '@/api/types';
import { Button, Card, Footer, Row, Screen, Text } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { colors, radius, shadow } from '@/theme';
import { money } from '@/utils/format';

export default function StoreBagSuccessScreen() {
  const params = useLocalSearchParams<{
    bagId?: string;
    title?: string;
    category?: string;
    price?: string;
    originalPrice?: string;
    quantity?: string;
    pickupStart?: string;
    pickupEnd?: string;
    image?: string;
  }>();

  const { store: authStore } = useAuth();
  const dashboardQuery = useQuery({
    queryKey: ['store-dashboard'],
    queryFn: async () => (await api.get<StoreDashboard>('/stores/mine/dashboard')).data,
  });

  const bagsQuery = useQuery({
    queryKey: ['store-bags'],
    queryFn: async () => (await api.get<Bag[]>('/stores/mine/bags')).data,
    enabled: !!params.bagId && !params.title,
  });

  const matchedBag = params.bagId ? bagsQuery.data?.find((b) => b._id === params.bagId) : undefined;
  const store = dashboardQuery.data?.store ?? authStore;

  const title = params.title || matchedBag?.title || 'Túi bất ngờ';
  const category = params.category || matchedBag?.category || '';
  const price = params.price ? Number(params.price) : (matchedBag?.price ?? 0);
  const originalPrice = params.originalPrice
    ? Number(params.originalPrice)
    : matchedBag?.originalPrice;
  const quantity = params.quantity ? Number(params.quantity) : (matchedBag?.quantity ?? 1);
  const pickupStart = params.pickupStart || matchedBag?.pickupStart || '--:--';
  const pickupEnd = params.pickupEnd || matchedBag?.pickupEnd || '--:--';
  const bagImg = imageUrl(params.image || matchedBag?.image);
  const storeLogo = imageUrl(store?.logo);

  const summaryCategory = category ? `túi ${category.toLowerCase()}` : 'túi bất ngờ';

  return (
    <Screen
      bg={colors.surface}
      scroll
      contentStyle={{
        paddingTop: 40,
        paddingBottom: 16,
        gap: 14,
        alignItems: 'center',
      }}
      footer={
        <Footer style={{ backgroundColor: colors.surface, gap: 14, paddingBottom: 12 }}>
          <Button label="Xem danh sách túi" onPress={() => router.replace('/store/bags')} />
          <Button
            label="Tạo thêm túi khác"
            variant="secondary"
            onPress={() => router.replace('/store/bag-create')}
          />
        </Footer>
      }
    >
      <View
        style={{
          width: 150,
          height: 150,
          borderRadius: 75,
          backgroundColor: colors.primary50,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          style={{
            width: 96,
            height: 96,
            borderRadius: 48,
            backgroundColor: colors.primary500,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Check size={52} color={colors.onPrimary} strokeWidth={2.5} />
        </View>
      </View>

      <Text variant="h1" center>
        Túi bất ngờ đã được đăng!
      </Text>

      <Text variant="body" color={colors.textSecondary} center>
        Khách hàng quanh bạn đã có thể đặt {quantity} {summaryCategory} trong khung {pickupStart} –{' '}
        {pickupEnd}.
      </Text>

      <Text variant="bodySMedium" color={colors.textSecondary} style={{ alignSelf: 'flex-start' }}>
        Khách hàng sẽ thấy như sau:
      </Text>

      <Card
        style={{
          width: '100%',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          padding: 12,
          borderWidth: 0,
          ...shadow.card,
        }}
      >
        <View
          style={{
            width: 96,
            height: 96,
            borderRadius: radius.md,
            backgroundColor: colors.primary50,
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          {bagImg ? (
            <Image source={{ uri: bagImg }} style={{ width: 96, height: 96 }} resizeMode="cover" />
          ) : (
            <View style={{ alignItems: 'center', gap: 4, paddingBottom: 20 }}>
              <ImageIcon size={24} color={colors.primary500} strokeWidth={2} />
              <Text variant="caption" color={colors.primary700}>
                Ảnh
              </Text>
            </View>
          )}
          <View
            style={{
              position: 'absolute',
              left: 6,
              bottom: 6,
              borderRadius: radius.pill,
              backgroundColor: colors.accent500,
              paddingHorizontal: 8,
              paddingVertical: 3,
            }}
          >
            <Text variant="captionMedium" color={colors.onPrimary}>
              Còn {quantity} túi
            </Text>
          </View>
        </View>

        <View style={{ flex: 1, gap: 4, minWidth: 0 }}>
          <Row gap={4}>
            <View
              style={{
                width: 20,
                height: 20,
                borderRadius: 10,
                backgroundColor: colors.primary50,
                overflow: 'hidden',
              }}
            >
              {storeLogo ? <Image source={{ uri: storeLogo }} style={{ width: 20, height: 20 }} /> : null}
            </View>
            <Text variant="captionMedium" color={colors.textSecondary} numberOfLines={1} style={{ flex: 1 }}>
              {store?.name ?? 'Cửa hàng của bạn'}
            </Text>
            {store?.rating !== undefined && store.rating > 0 ? (
              <Row gap={3}>
                <Star size={12} color={colors.warning} fill={colors.warning} />
                <Text variant="captionMedium" color={colors.textSecondary}>
                  {store.rating.toFixed(1)}
                </Text>
              </Row>
            ) : null}
          </Row>

          <Text variant="bodyMedium" numberOfLines={1}>
            {title}
          </Text>

          <Row gap={4}>
            <Clock size={15} color={colors.textSecondary} strokeWidth={2} />
            <Text variant="caption" color={colors.textSecondary} numberOfLines={1} style={{ flex: 1 }}>
              Nhận hôm nay {pickupStart} – {pickupEnd}
            </Text>
          </Row>

          <Row gap={6}>
            <Text variant="h3" color={colors.primary500}>
              {money(price)}
            </Text>
            {originalPrice && originalPrice > price ? (
              <Text variant="caption" color={colors.textTertiary}>
                {money(originalPrice)}
              </Text>
            ) : null}
          </Row>
        </View>
      </Card>

      <Row
        gap={8}
        style={{
          width: '100%',
          backgroundColor: colors.accent50,
          borderRadius: radius.md,
          padding: 12,
        }}
      >
        <Bell size={20} color={colors.accent500} strokeWidth={2} />
        <Text variant="bodyS" color={colors.text} style={{ flex: 1 }}>
          Túi đã hiển thị cho khách hàng quanh bạn và khách đang yêu thích cửa hàng.
        </Text>
      </Row>
    </Screen>
  );
}

