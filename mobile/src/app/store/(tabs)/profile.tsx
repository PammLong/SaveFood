import { Alert, Image, Pressable, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import {
  BadgeCheck,
  Bell,
  ChevronRight,
  Clock,
  CreditCard,
  HandHeart,
  HelpCircle,
  Image as ImageIcon,
  LogOut,
  LucideIcon,
  Pencil,
  Star,
  Store as StoreIcon,
  Users,
} from 'lucide-react-native';
import { api, errorMessage, imageUrl } from '@/api/client';
import type { Store } from '@/api/types';
import { Button, Card, Loading, Row, Screen, Text } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { colors, radius, shadow } from '@/theme';

function todayHours(openingHours?: Store['openingHours']) {
  if (!openingHours) return '07:00 – 21:00';
  const day = new Date().getDay();
  const key = day === 0 ? 'CN' : `T${day + 1}`;
  const slot = openingHours[key];
  if (!slot || !slot.open) return 'Nghỉ';
  return `${slot.from} – ${slot.to}`;
}

function formatJoinMonth(iso?: string) {
  if (!iso) return '2026';
  const d = new Date(iso);
  return `${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

type SettingsRowProps = {
  icon: LucideIcon;
  label: string;
  value?: string;
  danger?: boolean;
  last?: boolean;
  onPress: () => void;
};

function SettingsRow({ icon: Icon, label, value, danger, last, onPress }: SettingsRowProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        height: 56,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 14,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: colors.border,
        backgroundColor: pressed ? colors.bg : colors.surface,
      })}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 10,
          backgroundColor: danger ? colors.errorBg : colors.primary50,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon size={18} color={danger ? colors.error : colors.primary500} strokeWidth={2} />
      </View>
      <Text variant="bodySMedium" color={danger ? colors.error : colors.text} style={{ flex: 1 }}>
        {label}
      </Text>
      {value ? (
        <Text variant="caption" color={colors.textSecondary}>
          {value}
        </Text>
      ) : null}
      <ChevronRight size={18} color={colors.textTertiary} strokeWidth={2} />
    </Pressable>
  );
}

export default function StoreProfileScreen() {
  const { user, logout } = useAuth();
  const storeQuery = useQuery({
    queryKey: ['store-profile'],
    queryFn: async () => (await api.get<Store>('/stores/mine')).data,
  });

  const store = storeQuery.data;
  const logoUri = imageUrl(store?.logo);
  const bankInfo = store?.settings?.bank as { short?: string; last4?: string } | undefined;
  const bankSummary = bankInfo?.short && bankInfo?.last4 ? `${bankInfo.short} •••• ${bankInfo.last4}` : 'Chưa liên kết';
  const staffCount = Number(store?.settings?.staffCount ?? 2);

  const confirmLogout = () => {
    Alert.alert('Đăng xuất?', 'Bạn có chắc muốn đăng xuất khỏi FoodSave?', [
      { text: 'Ở lại', style: 'cancel' },
      {
        text: 'Đăng xuất',
        style: 'destructive',
        onPress: async () => {
          try {
            await logout();
            router.replace('/(auth)/role');
          } catch (error) {
            Alert.alert('Không thể đăng xuất', error instanceof Error ? error.message : 'Đã có lỗi xảy ra');
          }
        },
      },
    ]);
  };

  return (
    <Screen
      bg={colors.bg}
      edges={['top']}
      scroll
      contentStyle={{ paddingTop: 12, paddingBottom: 24, gap: 12 }}
      refreshControl={
        <RefreshControl
          refreshing={storeQuery.isRefetching}
          onRefresh={() => storeQuery.refetch()}
          tintColor={colors.primary500}
          colors={[colors.primary500]}
        />
      }
    >
      {storeQuery.isLoading ? <Loading style={{ minHeight: 200 }} /> : null}

      {storeQuery.isError ? (
        <Card style={{ alignItems: 'center', gap: 12, paddingVertical: 24 }}>
          <Text variant="bodyS" color={colors.error} center>
            {errorMessage(storeQuery.error)}
          </Text>
          <Button label="Thử lại" size="S" variant="secondary" full={false} onPress={() => storeQuery.refetch()} />
          <Button label="Đăng ký cửa hàng" size="S" full={false} onPress={() => router.push('/store/onboard/register')} />
        </Card>
      ) : null}

      {store ? (
        <>
          <Row gap={14} style={{ paddingVertical: 4 }}>
            <View
              style={{
                width: 64,
                height: 64,
                borderRadius: radius.md,
                backgroundColor: colors.primary50,
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                gap: 2,
              }}
            >
              {logoUri ? (
                <Image source={{ uri: logoUri }} style={{ width: 64, height: 64 }} resizeMode="cover" />
              ) : (
                <>
                  <ImageIcon size={22} color={colors.primary500} strokeWidth={2} />
                  <Text variant="caption" color={colors.primary700}>
                    Logo
                  </Text>
                </>
              )}
            </View>

            <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
              <Row gap={5}>
                <Text variant="h3" numberOfLines={1} style={{ flexShrink: 1 }}>
                  {store.name}
                </Text>
                {store.verified !== false ? (
                  <BadgeCheck size={17} color={colors.primary500} strokeWidth={2} />
                ) : null}
              </Row>

              <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>
                {[store.category, store.address].filter(Boolean).join(' · ') || 'Chưa cập nhật địa chỉ'}
              </Text>

              <Row gap={4}>
                <Star size={14} color={colors.warning} fill={colors.warning} />
                <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>
                  {(store.rating ?? 0).toFixed(1)} ({store.reviewCount ?? 0}) · Đối tác từ{' '}
                  {formatJoinMonth(user?.createdAt)}
                </Text>
              </Row>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Chỉnh sửa thông tin cửa hàng"
              hitSlop={8}
              onPress={() => router.push('/store/onboard/register')}
            >
              <Pencil size={22} color={colors.textSecondary} strokeWidth={2} />
            </Pressable>
          </Row>

          <Text variant="bodySMedium" color={colors.textSecondary} style={{ marginTop: 4 }}>
            Cửa hàng
          </Text>

          <Card style={{ padding: 0, borderWidth: 0, overflow: 'hidden', ...shadow.card }}>
            <SettingsRow
              icon={StoreIcon}
              label="Thông tin cửa hàng"
              onPress={() => router.push('/store/onboard/register')}
            />
            <SettingsRow
              icon={Clock}
              label="Giờ mở cửa"
              value={todayHours(store.openingHours)}
              onPress={() => router.push('/store/opening-hours')}
            />
            <SettingsRow
              icon={ImageIcon}
              label="Ảnh & giới thiệu"
              onPress={() =>
                Alert.alert('Ảnh & giới thiệu', 'Bạn có thể cập nhật mô tả và ảnh bìa cửa hàng trong mục Thông tin cửa hàng.')
              }
            />
            <SettingsRow
              icon={Users}
              label="Nhân viên"
              value={`${staffCount} người`}
              onPress={() =>
                Alert.alert('Quản lý nhân viên', `Hiện có ${staffCount} tài khoản nhân viên đang hoạt động (demo cục bộ).`)
              }
            />
            <SettingsRow
              icon={HandHeart}
              label="Quyên góp đồ ăn dư"
              last
              onPress={() => router.push('/store/donate-surplus')}
            />
          </Card>

          <Text variant="bodySMedium" color={colors.textSecondary} style={{ marginTop: 4 }}>
            Thanh toán
          </Text>

          <Card style={{ padding: 0, borderWidth: 0, overflow: 'hidden', ...shadow.card }}>
            <SettingsRow
              icon={CreditCard}
              label="Tài khoản nhận tiền"
              value={bankSummary}
              last
              onPress={() => router.push('/store/withdraw')}
            />
          </Card>

          <Text variant="bodySMedium" color={colors.textSecondary} style={{ marginTop: 4 }}>
            Khác
          </Text>

          <Card style={{ padding: 0, borderWidth: 0, overflow: 'hidden', ...shadow.card }}>
            <SettingsRow
              icon={Bell}
              label="Cài đặt"
              onPress={() => router.push('/store/settings')}
            />
            <SettingsRow
              icon={HelpCircle}
              label="Trợ giúp đối tác"
              onPress={() =>
                Alert.alert('Hỗ trợ đối tác FoodSave', 'Hotline: 1900 1234\nEmail: partner@foodsave.vn')
              }
            />
            <SettingsRow
              icon={LogOut}
              label="Đăng xuất"
              danger
              last
              onPress={confirmLogout}
            />
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
