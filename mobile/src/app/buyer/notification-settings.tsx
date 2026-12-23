import { useState } from 'react';
import { Alert, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { Bell, Gift, Mail, Megaphone, PackageCheck, Smartphone } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { User } from '@/api/types';
import { Card, Loading, Screen, Text, Toggle, TopAppBar } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { colors, radius } from '@/theme';
import { useMutation } from '@tanstack/react-query';

const DEFAULT_SETTINGS: Record<string, boolean> = {
  newBags: true,
  pickupReminders: true,
  challenges: true,
  donationUpdates: true,
  promotions: false,
  push: true,
  email: false,
  sms: false,
};

const GROUPS = [
  {
    title: 'Hoạt động',
    rows: [
      { key: 'newBags', title: 'Túi mới từ cửa hàng yêu thích', detail: 'Thông báo khi cửa hàng có túi mới', icon: PackageCheck },
      { key: 'pickupReminders', title: 'Nhắc giờ nhận túi', detail: 'Nhắc trước giờ nhận đơn hàng', icon: Bell },
      { key: 'challenges', title: 'Thử thách & điểm thưởng', detail: 'Cập nhật tiến độ và huy hiệu', icon: Gift },
      { key: 'donationUpdates', title: 'Cập nhật quyên góp', detail: 'Tin mới từ chiến dịch bạn ủng hộ', icon: Megaphone },
    ],
  },
  {
    title: 'Khuyến mãi',
    rows: [
      { key: 'promotions', title: 'Ưu đãi dành cho bạn', detail: 'Mã giảm giá và chương trình mới', icon: Gift },
    ],
  },
  {
    title: 'Kênh nhận',
    rows: [
      { key: 'push', title: 'Thông báo trên ứng dụng', detail: 'Thông báo đẩy trên thiết bị', icon: Smartphone },
      { key: 'email', title: 'Email', detail: 'Cập nhật qua địa chỉ email tài khoản', icon: Mail },
      { key: 'sms', title: 'Tin nhắn SMS', detail: 'Thông báo qua số điện thoại', icon: Smartphone },
    ],
  },
];

export default function NotificationSettings() {
  const { user, ready, refresh, setUser } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const settings = { ...DEFAULT_SETTINGS, ...(user?.notificationSettings ?? {}) };

  const updateMutation = useMutation({
    mutationFn: async (nextSettings: Record<string, boolean>) => {
      const { data } = await api.patch<{ user: User }>('/users/me', { notificationSettings: nextSettings });
      return data.user;
    },
    onSuccess: setUser,
  });

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refresh();
    } catch (error) {
      Alert.alert('Không thể tải cài đặt', errorMessage(error));
    } finally {
      setRefreshing(false);
    }
  };

  if (!ready) return <Loading />;

  return (
    <Screen
      scroll
      contentStyle={{ paddingTop: 8, paddingBottom: 24, gap: 18 }}
      header={<TopAppBar title="Cài đặt thông báo" onBack={() => router.back()} />}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary500} colors={[colors.primary500]} />
      }
    >
      <Text variant="bodyS" color={colors.textSecondary}>
        Chọn những cập nhật FoodSave có thể gửi đến bạn.
      </Text>

      {GROUPS.map((group) => (
        <View key={group.title} style={{ gap: 9 }}>
          <Text variant="bodySMedium" color={colors.textSecondary}>{group.title}</Text>
          <Card style={{ paddingVertical: 2 }}>
            {group.rows.map(({ key, title, detail, icon: Icon }, index) => (
              <View key={key}>
                {index > 0 ? <View style={{ height: 1, backgroundColor: colors.border }} /> : null}
                <View style={{ minHeight: 70, flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 9 }}>
                  <View style={{ width: 38, height: 38, borderRadius: radius.md, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={18} color={colors.primary700} />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text variant="bodySMedium">{title}</Text>
                    <Text variant="caption" color={colors.textSecondary}>{detail}</Text>
                  </View>
                  <Toggle
                    value={settings[key] ?? false}
                    onChange={(value) => {
                      if (!updateMutation.isPending && user) {
                        updateMutation.mutate({ ...settings, [key]: value });
                      }
                    }}
                  />
                </View>
              </View>
            ))}
          </Card>
        </View>
      ))}

      {updateMutation.isError ? <Text variant="caption" color={colors.error}>{errorMessage(updateMutation.error)}</Text> : null}
      {!user ? <Text variant="bodyS">Vui lòng đăng nhập để lưu tùy chọn thông báo.</Text> : null}
    </Screen>
  );
}
