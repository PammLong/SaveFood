// B-05 Chọn vai trò
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { HeartHandshake, ShoppingBag, Store, LucideIcon } from 'lucide-react-native';
import { Button, Footer, Radio, Screen, Text } from '@/components/ui';
import { colors, radius } from '@/theme';
import type { Role } from '@/api/types';
import { roleFromParam } from '@/utils/flows';

const ROLES: { role: Role; icon: LucideIcon; title: string; desc: string }[] = [
  { role: 'buyer', icon: ShoppingBag, title: 'Người mua', desc: 'Tìm và mua đồ ăn giá tốt gần bạn' },
  { role: 'store', icon: Store, title: 'Cửa hàng đối tác', desc: 'Đăng bán đồ ăn dư, giảm lãng phí, tăng doanh thu' },
  { role: 'volunteer', icon: HeartHandshake, title: 'Tình nguyện viên', desc: 'Nhận và giao suất ăn đến người khó khăn' },
];

function RoleOptionCard({ icon: Icon, title, desc, selected, onPress }: { icon: LucideIcon; title: string; desc: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        height: 80,
        padding: 16,
        borderRadius: radius.lg,
        borderWidth: selected ? 1.5 : 1,
        borderColor: selected ? colors.primary500 : colors.border,
        backgroundColor: selected ? colors.primary50 : colors.surface,
      }}
    >
      <View style={{ width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? colors.surface : colors.primary50 }}>
        <Icon size={24} color={selected ? colors.text : colors.primary500} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyMedium">{title}</Text>
        <Text variant="bodyS" color={colors.textSecondary}>
          {desc}
        </Text>
      </View>
      <Radio checked={selected} />
    </Pressable>
  );
}

export default function RolePicker() {
  const { next, role: requestedRole } = useLocalSearchParams<{ next?: string; role?: string }>();
  const [role, setRole] = useState<Role | null>(() =>
    roleFromParam(requestedRole) ?? (next === 'register' ? null : 'buyer'),
  );

  useEffect(() => {
    setRole(roleFromParam(requestedRole) ?? (next === 'register' ? null : 'buyer'));
  }, [next, requestedRole]);

  const continueFlow = () => {
    if (!role) return;
    if (next === 'register') {
      router.push({ pathname: '/(auth)/register', params: { role } });
      return;
    }
    router.push({ pathname: '/(auth)/login', params: { role } });
  };

  return (
    <Screen
      contentStyle={{ paddingTop: 24, gap: 12 }}
      footer={
        <Footer style={{ paddingTop: 0, paddingBottom: 24 }}>
          <Button label="Tiếp tục" disabled={!role} onPress={continueFlow} />
        </Footer>
      }
    >
      <Text variant="h1">Bạn là ai?</Text>
      <Text color={colors.textSecondary}>Chọn vai trò để FoodSave phục vụ bạn tốt nhất. Bạn có thể đổi lại trong phần Cài đặt.</Text>
      <View style={{ height: 12 }} />
      {ROLES.map((r) => (
        <RoleOptionCard key={r.role} icon={r.icon} title={r.title} desc={r.desc} selected={role === r.role} onPress={() => setRole(r.role)} />
      ))}
    </Screen>
  );
}
