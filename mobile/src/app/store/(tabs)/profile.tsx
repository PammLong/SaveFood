import { Alert, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { MapPin, Phone, Store as StoreIcon, UserRound, LogOut } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { Store } from '@/api/types';
import { Button, Card, Loading, Row, Screen, Text } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { colors, radius } from '@/theme';
import { money } from '@/utils/format';

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

export default function StoreProfile() {
  const { user, logout } = useAuth();
  const storeQuery = useQuery({
    queryKey: ['store-profile'],
    queryFn: async () => (await api.get<Store>('/stores/mine')).data,
  });
  const store = storeQuery.data;
  const hours = store?.openingHours;

  const confirmLogout = () => {
    Alert.alert('Đăng xuất?', 'Bạn có chắc muốn đăng xuất khỏi FoodSave?', [
      { text: 'Ở lại', style: 'cancel' },
      {
        text: 'Đăng xuất',
        style: 'destructive',
        onPress: async () => {
          try {
            await logout();
            router.replace('/(auth)/login');
          } catch (error) {
            Alert.alert('Không thể đăng xuất', error instanceof Error ? error.message : 'Đã có lỗi xảy ra');
          }
        },
      },
    ]);
  };

  return (
    <Screen
      scroll
      contentStyle={{ paddingTop: 16, paddingBottom: 24, gap: 16 }}
      refreshControl={
        <RefreshControl
          refreshing={storeQuery.isRefetching}
          onRefresh={() => storeQuery.refetch()}
          tintColor={colors.primary500}
          colors={[colors.primary500]}
        />
      }
    >
      <View style={{ gap: 4 }}>
        <Text variant="h1">Hồ sơ cửa hàng</Text>
        <Text variant="bodyS" color={colors.textSecondary}>Thông tin cửa hàng và tài khoản đối tác.</Text>
      </View>

      {storeQuery.isLoading ? <Loading style={{ minHeight: 180 }} /> : null}
      {storeQuery.isError ? (
        <Card style={{ alignItems: 'center', gap: 12 }}>
          <Text variant="bodyS" color={colors.error} center>{errorMessage(storeQuery.error)}</Text>
          <Button label="Thử lại" size="S" variant="secondary" onPress={() => storeQuery.refetch()} />
          <Button label="Đăng ký cửa hàng" size="S" onPress={() => router.push('/store/onboard/register')} />
        </Card>
      ) : null}

      {store ? (
        <>
          <Card style={{ gap: 14 }}>
            <Row gap={12}>
              <View style={{ width: 54, height: 54, borderRadius: radius.md, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center' }}>
                <StoreIcon size={28} color={colors.primary500} />
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <Text variant="h3">{store.name}</Text>
                <Text variant="caption" color={store.status === 'approved' ? colors.primary700 : colors.warning}>
                  {store.status === 'approved' ? 'Đối tác FoodSave' : store.status === 'rejected' ? 'Hồ sơ cần cập nhật' : 'Hồ sơ đang chờ duyệt'}
                </Text>
              </View>
            </Row>
            <View style={{ height: 1, backgroundColor: colors.border }} />
            <Row gap={10}>
              <UserRound size={18} color={colors.primary500} />
              <View style={{ flex: 1 }}>
                <Text variant="caption" color={colors.textSecondary}>Chủ cửa hàng</Text>
                <Text variant="bodySMedium">{user?.name ?? 'Chưa cập nhật'}</Text>
              </View>
            </Row>
            {store.address ? (
              <Row gap={10}>
                <MapPin size={18} color={colors.primary500} />
                <View style={{ flex: 1 }}>
                  <Text variant="caption" color={colors.textSecondary}>Địa chỉ</Text>
                  <Text variant="bodySMedium">{store.address}</Text>
                </View>
              </Row>
            ) : null}
            {store.phone ? (
              <Row gap={10}>
                <Phone size={18} color={colors.primary500} />
                <View style={{ flex: 1 }}>
                  <Text variant="caption" color={colors.textSecondary}>Số điện thoại cửa hàng</Text>
                  <Text variant="bodySMedium">{store.phone}</Text>
                </View>
              </Row>
            ) : null}
            {store.category ? (
              <Row between>
                <Text variant="bodyS" color={colors.textSecondary}>Danh mục</Text>
                <Text variant="bodySMedium">{store.category}</Text>
              </Row>
            ) : null}
          </Card>

          <Card style={{ gap: 8, backgroundColor: colors.primary50, borderColor: colors.primary50 }}>
            <Text variant="caption" color={colors.textSecondary}>Số dư cửa hàng</Text>
            <Text variant="h2" color={colors.primary700}>{money(store.balance)}</Text>
            <Text variant="caption" color={colors.textSecondary}>Số dư được cập nhật khi đơn hàng hoàn tất.</Text>
          </Card>

          <Card style={{ gap: 12 }}>
            <Text variant="h3">Giờ mở cửa</Text>
            {WEEKDAYS.map((day) => {
              const schedule = hours?.[day];
              return (
                <Row key={day} between>
                  <Text variant="bodyS" color={colors.textSecondary}>{day}</Text>
                  <Text variant="bodySMedium">
                    {!schedule || !schedule.open ? 'Đóng cửa' : `${schedule.from} – ${schedule.to}`}
                  </Text>
                </Row>
              );
            })}
          </Card>

          <Card style={{ gap: 6 }}>
            <Text variant="caption" color={colors.textSecondary}>Email tài khoản</Text>
            <Text variant="bodySMedium">{user?.email ?? 'Chưa cập nhật'}</Text>
          </Card>
        </>
      ) : null}

      <Button label="Đăng xuất" variant="danger" icon={LogOut} onPress={confirmLogout} />
    </Screen>
  );
}
