import { useState } from 'react';
import { Alert, Image, Pressable, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight, ClipboardList, Clock3, LogOut, Map, MapPin, UserRound } from 'lucide-react-native';
import { errorMessage, imageUrl } from '@/api/client';
import { Button, Card, Loading, Row, Screen, Text } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { colors, radius } from '@/theme';
import { initials, num } from '@/utils/format';

function ProfileLink({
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

export default function VolunteerProfile() {
  const { user, ready, logout, refresh } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refresh();
    } catch (error) {
      Alert.alert('Không thể tải hồ sơ', errorMessage(error));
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
            Alert.alert('Không thể đăng xuất', errorMessage(error));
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
      <Text variant="h1">Hồ sơ tình nguyện viên</Text>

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
            <Row gap={10}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text variant="caption" color={colors.textSecondary}>Phương tiện</Text>
                <Text variant="bodySMedium">{user.vehicle || 'Chưa cập nhật'}</Text>
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text variant="caption" color={colors.textSecondary}>Khu vực</Text>
                <Text variant="bodySMedium">{user.area || 'Chưa cập nhật'}</Text>
              </View>
            </Row>
            <Row between>
              <Row gap={7}>
                <Clock3 size={17} color={colors.primary500} />
                <Text variant="bodyS" color={colors.textSecondary}>Giờ tình nguyện</Text>
              </Row>
              <Text variant="h3" color={colors.primary700}>{num(user.volunteerHours)} giờ</Text>
            </Row>
          </Card>

          <Card style={{ gap: 12 }}>
            <ProfileLink
              icon={ClipboardList}
              title="Nhiệm vụ của tôi"
              detail="Xem nhiệm vụ mới và nhiệm vụ đang thực hiện"
              onPress={() => router.push('/volunteer/tasks')}
            />
            <View style={{ height: 1, backgroundColor: colors.border }} />
            <ProfileLink
              icon={Map}
              title="Bản đồ nhiệm vụ"
              detail="Xem điểm nhận và điểm giao"
              onPress={() => router.push('/volunteer/map')}
            />
            <View style={{ height: 1, backgroundColor: colors.border }} />
            <ProfileLink
              icon={Clock3}
              title="Lịch sử tình nguyện"
              detail="Các chuyến đi đã nhận và hoàn thành"
              onPress={() => router.push('/volunteer/history')}
            />
            <View style={{ height: 1, backgroundColor: colors.border }} />
            <ProfileLink
              icon={MapPin}
              title="Cập nhật hồ sơ"
              detail="Phương tiện, khu vực và thông tin liên hệ"
              onPress={() => router.push('/volunteer/onboard')}
            />
          </Card>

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
