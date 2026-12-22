import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { House, Leaf, Map, ShoppingBag, User } from 'lucide-react-native';
import { Text } from '@/components/ui';
import { colors } from '@/theme';

const ITEMS = [
  { title: 'Trang chủ', path: '/buyer/home', Icon: House, active: true },
  { title: 'Bản đồ', path: '/buyer/map', Icon: Map, active: false },
  { title: 'Đơn hàng', path: '/buyer/orders', Icon: ShoppingBag, active: false },
  { title: 'Tác động', path: '/buyer/impact', Icon: Leaf, active: false },
  { title: 'Tài khoản', path: '/buyer/account', Icon: User, active: false },
] as const;

export function DonationBottomNav() {
  return (
    <View style={{ height: 84, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 8, paddingBottom: 5 }}>
      <View style={{ flex: 1, flexDirection: 'row' }}>
        {ITEMS.map(({ title, path, Icon, active }) => (
          <Pressable key={title} accessibilityRole="button" onPress={() => router.replace(path)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
            <Icon size={22} color={active ? colors.primary500 : colors.textTertiary} strokeWidth={2} />
            <Text variant="captionMedium" color={active ? colors.primary500 : colors.textTertiary}>{title}</Text>
          </Pressable>
        ))}
      </View>
      <View style={{ width: 134, height: 5, borderRadius: 3, backgroundColor: colors.text, alignSelf: 'center', marginTop: 3 }} />
    </View>
  );
}
