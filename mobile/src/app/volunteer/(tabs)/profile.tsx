import { useState } from 'react';
import { Alert, Image, Pressable, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { Bell, CarFront, ChevronRight, Clock3, LogOut, MapPin, ShieldCheck, UserRound } from 'lucide-react-native';
import { errorMessage, imageUrl } from '@/api/client';
import { Button, Card, Loading, Row, Screen, Text } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { colors, radius } from '@/theme';
import { initials, num } from '@/utils/format';

function ProfileLink({ icon: Icon, title, detail, onPress, danger = false }: { icon: typeof UserRound; title: string; detail?: string; onPress: () => void; danger?: boolean }) {
  return <Pressable onPress={onPress} accessibilityRole="button"><Row gap={12} style={{ minHeight: 52 }}><Icon size={20} color={danger ? colors.error : colors.primary500} /><View style={{ flex: 1, gap: 2 }}><Text variant="bodySMedium" color={danger ? colors.error : colors.text}>{title}</Text>{detail ? <Text variant="caption" color={colors.textSecondary}>{detail}</Text> : null}</View><ChevronRight size={18} color={colors.textTertiary} /></Row></Pressable>;
}

export default function VolunteerProfile() {
  const { user, ready, logout, refresh } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const refreshProfile = async () => { setRefreshing(true); try { await refresh(); } catch (error) { Alert.alert('Không thể tải hồ sơ', errorMessage(error)); } finally { setRefreshing(false); } };
  const confirmLogout = () => Alert.alert('Đăng xuất?', 'Bạn có chắc muốn đăng xuất khỏi FoodSave?', [{ text: 'Ở lại', style: 'cancel' }, { text: 'Đăng xuất', style: 'destructive', onPress: async () => { try { await logout(); router.replace('/(auth)/login'); } catch (error) { Alert.alert('Không thể đăng xuất', errorMessage(error)); } } }]);
  if (!ready) return <Loading />;
  return <Screen scroll contentStyle={{ paddingTop: 8, paddingBottom: 24, gap: 10 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refreshProfile} tintColor={colors.primary500} colors={[colors.primary500]} />}>
    {user ? <>
      <Card style={{ padding: 12 }}><Row gap={12}>
        {user.avatar ? <Image source={{ uri: imageUrl(user.avatar) }} style={{ width: 60, height: 60, borderRadius: 30 }} /> : <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: colors.accent50, alignItems: 'center', justifyContent: 'center' }}><Text variant="h3" color={colors.accent500}>{initials(user.name)}</Text></View>}
        <View style={{ flex: 1, gap: 2 }}><Text variant="h3">{user.name}</Text><Text variant="caption" color={colors.textSecondary}>Tình nguyện viên từ 03/2026</Text><Row gap={5}><ShieldCheck size={14} color={colors.accent500} /><Text variant="captionMedium" color={colors.accent500}>Hạng Bạc · {num(user.volunteerHours)} giờ</Text></Row></View>
        <Pressable onPress={() => router.push('/volunteer/onboard')} accessibilityLabel="Sửa hồ sơ"><UserRound size={21} color={colors.primary500} /></Pressable>
      </Row></Card>
      <Text variant="bodySMedium" style={{ marginTop: 4 }}>Hoạt động</Text>
      <Card style={{ paddingVertical: 4, paddingHorizontal: 12, gap: 2 }}>
        <ProfileLink icon={UserRound} title="Thông tin cá nhân" detail={user.email} onPress={() => router.push('/volunteer/onboard')} />
        <ProfileLink icon={MapPin} title="Khu vực & lịch rảnh" detail={user.area || 'Cập nhật khu vực hoạt động'} onPress={() => router.push('/volunteer/onboard')} />
        <ProfileLink icon={CarFront} title="Phương tiện" detail={user.vehicle || 'Cập nhật phương tiện'} onPress={() => router.push('/volunteer/onboard')} />
        <ProfileLink icon={Clock3} title="Giờ & chứng nhận" detail={`${num(user.volunteerHours)} giờ tình nguyện`} onPress={() => router.push('/volunteer/hours')} />
      </Card>
      <Text variant="bodySMedium" style={{ marginTop: 4 }}>Ứng dụng</Text>
      <Card style={{ paddingVertical: 4, paddingHorizontal: 12, gap: 2 }}>
        <ProfileLink icon={Bell} title="Thông báo" onPress={() => router.push('/volunteer/notifications')} />
        <ProfileLink icon={ShieldCheck} title="Hướng dẫn an toàn thực phẩm" detail="Cách nhận, bảo quản và trao đồ ăn" onPress={() => Alert.alert('An toàn thực phẩm', 'Giữ đồ ăn đúng nhiệt độ, kiểm tra bao bì và hạn dùng. Rửa tay trước khi trao; không giao thực phẩm có dấu hiệu hư hỏng.')} />
      </Card>
      <Card style={{ paddingVertical: 4, paddingHorizontal: 12 }}><ProfileLink icon={LogOut} title="Đăng xuất" danger onPress={confirmLogout} /></Card>
    </> : <Card style={{ alignItems: 'center', gap: 12, paddingVertical: 24, borderRadius: radius.lg }}><Text variant="bodySMedium">Bạn chưa đăng nhập</Text><Button label="Đăng nhập" size="S" onPress={() => router.replace('/(auth)/login')} /></Card>}
  </Screen>;
}
