import { useState } from 'react';
import { Alert, Image, Pressable, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight, Leaf, LogOut, MapPin, ShoppingBag, UserRound } from 'lucide-react-native';
import { imageUrl } from '@/api/client';
import { Button, Card, Loading, Row, Screen, Text } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { colors, radius } from '@/theme';
import { initials, money, num } from '@/utils/format';

function AccountLink({ icon: Icon, title, detail, onPress }: { icon: typeof UserRound; title: string; detail?: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ opacity: pressed ? 0.7 : 1 }]}>
      <Row gap={12} style={{ minHeight: 52 }}>
        <Icon size={20} color={colors.primary500} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="bodySMedium">{title}</Text>
          {detail ? <Text variant="caption" color={colors.textSecondary}>{detail}</Text> : null}
        </View>
        <ChevronRight size={18} color={colors.textTertiary} />
      </Row>
    </Pressable>
  );
}

export default function BuyerAccount() {
  const { user, ready, logout, refresh } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refresh();
    } catch (error) {
      Alert.alert('Không thể tải tài khoản', error instanceof Error ? error.message : 'Đã có lỗi xảy ra');
    } finally {
      setRefreshing(false);
    }
  };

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

  if (!ready) return <Loading />;

  return (
    <Screen
      scroll
      contentStyle={{ paddingTop: 16, paddingBottom: 24, gap: 16 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={colors.primary500}
          colors={[colors.primary500]}
        />
      }
    >
      <Text variant="h1">Tài khoản</Text>

      {user ? (
        <>
          <Card style={{ gap: 14 }}>
            <Row gap={12}>
              {user.avatar ? (
                <Image
                  source={{ uri: imageUrl(user.avatar) }}
                  style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: colors.primary50 }}
                />
              ) : (
                <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center' }}>
                  <Text variant="h3" color={colors.primary700}>{initials(user.name)}</Text>
                </View>
              )}
              <View style={{ flex: 1, gap: 3 }}>
                <Text variant="h3">{user.name}</Text>
                <Text variant="bodyS" color={colors.textSecondary}>{user.email}</Text>
                {user.phone ? <Text variant="caption" color={colors.textSecondary}>{user.phone}</Text> : null}
              </View>
            </Row>
            <View style={{ height: 1, backgroundColor: colors.border }} />
            <Row between>
              <View style={{ alignItems: 'center', gap: 3, flex: 1 }}>
                <Text variant="bodySMedium" color={colors.primary700}>{user.points.toLocaleString('vi-VN')}</Text>
                <Text variant="caption" color={colors.textSecondary}>điểm FoodSave</Text>
              </View>
              <View style={{ width: 1, height: 36, backgroundColor: colors.border }} />
              <View style={{ alignItems: 'center', gap: 3, flex: 1 }}>
                <Text variant="bodySMedium" color={colors.primary700}>{user.impact.bagsSaved}</Text>
                <Text variant="caption" color={colors.textSecondary}>túi đã cứu</Text>
              </View>
              <View style={{ width: 1, height: 36, backgroundColor: colors.border }} />
              <View style={{ alignItems: 'center', gap: 3, flex: 1 }}>
                <Text variant="bodySMedium" color={colors.primary700}>{num(user.impact.kgSaved)} kg</Text>
                <Text variant="caption" color={colors.textSecondary}>thực phẩm</Text>
              </View>
            </Row>
            <Text variant="caption" color={colors.textSecondary}>Bạn đã tiết kiệm {money(user.impact.moneySaved)}.</Text>
          </Card>

          <Card style={{ gap: 12 }}>
            <AccountLink
              icon={ShoppingBag}
              title="Đơn hàng của tôi"
              detail="Theo dõi đơn và lịch sử mua hàng"
              onPress={() => router.push('/buyer/orders')}
            />
            <View style={{ height: 1, backgroundColor: colors.border }} />
            <AccountLink
              icon={Leaf}
              title="Tác động xanh"
              detail="Huy hiệu, thử thách và đóng góp"
              onPress={() => router.push('/buyer/impact')}
            />
            <View style={{ height: 1, backgroundColor: colors.border }} />
            <AccountLink
              icon={MapPin}
              title="Địa chỉ mặc định"
              detail={user.addresses.find((address) => address.isDefault)?.detail ?? 'Chưa thiết lập địa chỉ'}
              onPress={() => Alert.alert('Địa chỉ của bạn', user.addresses.map((address) => `${address.label ? `${address.label}: ` : ''}${address.detail ?? ''}`).join('\n') || 'Bạn chưa lưu địa chỉ nào.')}
            />
            <View style={{ height: 1, backgroundColor: colors.border }} />
            <AccountLink
              icon={UserRound}
              title="Sở thích ăn uống"
              detail={user.interests.length ? user.interests.join(', ') : 'Chưa cập nhật'}
              onPress={() => Alert.alert('Sở thích ăn uống', user.interests.length ? user.interests.join(', ') : 'Bạn chưa cập nhật sở thích.')}
            />
          </Card>

          <Button
            label="Đăng xuất"
            variant="danger"
            icon={LogOut}
            onPress={confirmLogout}
          />
        </>
      ) : (
        <Card style={{ alignItems: 'center', gap: 12, paddingVertical: 24, borderRadius: radius.lg }}>
          <Text variant="bodySMedium">Bạn chưa đăng nhập</Text>
          <Button label="Đăng nhập" size="S" onPress={() => router.replace('/(auth)/login')} />
        </Card>
      )}
    </Screen>
  );
}
