import { useState } from 'react';
import { Alert, Image, Pressable, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import {
  Bell,
  ChevronRight,
  CircleHelp,
  CreditCard,
  Gift,
  Languages,
  LogOut,
  MapPin,
  Pencil,
  TicketPercent,
  UserRound,
} from 'lucide-react-native';
import { api, imageUrl } from '@/api/client';
import type { CampaignSummary, User } from '@/api/types';
import { Button, Card, Loading, Row, Screen, Text } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { colors, radius } from '@/theme';
import { initials, num } from '@/utils/format';
import { useQuery } from '@tanstack/react-query';

function AccountLink({
  icon: Icon,
  title,
  detail,
  onPress,
}: {
  icon: typeof UserRound;
  title: string;
  detail?: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ opacity: pressed ? 0.7 : 1 }]}>
      <Row gap={12} style={{ minHeight: 54 }}>
        <View style={{ width: 38, height: 38, borderRadius: radius.md, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={19} color={colors.primary700} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="bodySMedium">{title}</Text>
          {detail ? <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>{detail}</Text> : null}
        </View>
        <ChevronRight size={18} color={colors.textTertiary} />
      </Row>
    </Pressable>
  );
}

function membershipTier(points: number) {
  if (points >= 2000) return 'Vàng';
  if (points >= 1000) return 'Bạc';
  return 'Đồng';
}

function avatarSource(avatar?: string) {
  if (!avatar) return undefined;
  return /^(file|blob|data):/.test(avatar) ? avatar : imageUrl(avatar);
}

export default function BuyerAccount() {
  const { user, ready, logout, refresh } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const campaignSummaryQuery = useQuery({
    queryKey: ['campaigns-summary'],
    queryFn: async () => (await api.get<CampaignSummary>('/campaigns/summary')).data,
    enabled: ready && !!user,
  });

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([refresh(), campaignSummaryQuery.refetch()]);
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
  const avatar = user ? avatarSource(user.avatar) : undefined;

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
      <Text variant="h1">Hồ sơ cá nhân</Text>

      {user ? (
        <>
          <Card style={{ gap: 14 }}>
            <Row gap={12}>
              {avatar ? (
                <Image
                  source={{ uri: avatar }}
                  style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.primary50 }}
                />
              ) : (
                <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center' }}>
                  <Text variant="h3" color={colors.primary700}>{initials(user.name)}</Text>
                </View>
              )}
              <View style={{ flex: 1, gap: 3 }}>
                <Text variant="h3">{user.name}</Text>
                <Text variant="bodyS" color={colors.textSecondary}>{user.email}</Text>
                <Text variant="caption" color={colors.accent500}>Thành viên {membershipTier(user.points)}</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Chỉnh sửa hồ sơ"
                onPress={() => router.push('/buyer/account-edit')}
                style={{ width: 38, height: 38, borderRadius: radius.pill, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}
              >
                <Pencil size={17} color={colors.primary700} />
              </Pressable>
            </Row>
            <Pressable
              onPress={() => router.push('/buyer/points-history')}
              style={{ alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 7, backgroundColor: colors.accent50 }}
            >
              <Text variant="captionMedium" color={colors.accent500}>{user.points.toLocaleString('vi-VN')} điểm thưởng  ·  Xem lịch sử</Text>
            </Pressable>
            <View style={{ height: 1, backgroundColor: colors.border }} />
            <Row>
              <View style={{ flex: 1, alignItems: 'center', gap: 3 }}>
                <Text variant="h3" color={colors.primary700}>{user.impact.bagsSaved.toLocaleString('vi-VN')}</Text>
                <Text variant="caption" color={colors.textSecondary}>Túi đã cứu</Text>
              </View>
              <View style={{ width: 1, height: 38, backgroundColor: colors.border }} />
              <View style={{ flex: 1, alignItems: 'center', gap: 3 }}>
                <Text variant="h3" color={colors.primary700}>{num(user.impact.kgSaved)} kg</Text>
                <Text variant="caption" color={colors.textSecondary}>Thực phẩm</Text>
              </View>
              <View style={{ width: 1, height: 38, backgroundColor: colors.border }} />
              <View style={{ flex: 1, alignItems: 'center', gap: 3 }}>
                <Text variant="h3" color={colors.primary700}>
                  {campaignSummaryQuery.isError ? '—' : campaignSummaryQuery.data?.myMeals.toLocaleString('vi-VN') ?? '…'}
                </Text>
                <Text variant="caption" color={colors.textSecondary}>Suất đã góp</Text>
              </View>
            </Row>
            {campaignSummaryQuery.isError ? (
              <Text variant="caption" color={colors.error}>Không tải được số liệu quyên góp.</Text>
            ) : null}
          </Card>

          <View style={{ gap: 8 }}>
            <Text variant="bodySMedium" color={colors.textSecondary}>Tài khoản</Text>
            <Card style={{ paddingVertical: 4 }}>
              <AccountLink icon={UserRound} title="Chỉnh sửa hồ sơ" detail="Họ tên, số điện thoại và thông tin cá nhân" onPress={() => router.push('/buyer/account-edit')} />
              <View style={{ height: 1, backgroundColor: colors.border }} />
              <AccountLink icon={MapPin} title="Địa chỉ đã lưu" detail={`${user.addresses.length} địa chỉ`} onPress={() => router.push('/buyer/addresses')} />
              <View style={{ height: 1, backgroundColor: colors.border }} />
              <AccountLink icon={CreditCard} title="Phương thức thanh toán" detail={`${user.cards.length} thẻ đã lưu`} onPress={() => router.push('/buyer/saved-payments')} />
              <View style={{ height: 1, backgroundColor: colors.border }} />
              <AccountLink icon={TicketPercent} title="Ví voucher" detail="Mã ưu đãi của bạn" onPress={() => router.push('/buyer/vouchers')} />
            </Card>
          </View>

          <View style={{ gap: 8 }}>
            <Text variant="bodySMedium" color={colors.textSecondary}>Cài đặt & hỗ trợ</Text>
            <Card style={{ paddingVertical: 4 }}>
              <AccountLink icon={Bell} title="Cài đặt thông báo" detail="Tùy chỉnh thông tin bạn muốn nhận" onPress={() => router.push('/buyer/notification-settings')} />
              <View style={{ height: 1, backgroundColor: colors.border }} />
              <AccountLink icon={Languages} title="Ngôn ngữ" detail={user.language?.toUpperCase() ?? 'VI'} onPress={() => router.push('/buyer/language')} />
              <View style={{ height: 1, backgroundColor: colors.border }} />
              <AccountLink icon={CircleHelp} title="Trợ giúp & FAQ" detail="Câu hỏi thường gặp và hỗ trợ" onPress={() => router.push('/buyer/help')} />
              <View style={{ height: 1, backgroundColor: colors.border }} />
              <AccountLink icon={Gift} title="Giới thiệu bạn bè" detail="Chia sẻ mã mời FoodSave" onPress={() => router.push('/buyer/refer-friends')} />
            </Card>
          </View>

          <Button label="Đăng xuất" variant="danger" icon={LogOut} onPress={confirmLogout} />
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
