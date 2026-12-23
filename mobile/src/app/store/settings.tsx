import { useEffect, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  ChevronRight,
  Clock,
  Globe,
  Info,
  LucideIcon,
  ShoppingBag,
  Trash2,
  Users,
} from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { Store } from '@/api/types';
import { Button, Card, Loading, Screen, Text, Toggle, TopAppBar } from '@/components/ui';
import { colors, shadow } from '@/theme';

type StoreSettingsState = {
  autoAccept: boolean;
  orderSound: boolean;
  pauseOrders: boolean;
};

function ToggleRow({
  icon: Icon,
  label,
  subtitle,
  value,
  last,
  onChange,
}: {
  icon: LucideIcon;
  label: string;
  subtitle?: string;
  value: boolean;
  last?: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <View
      style={{
        minHeight: 56,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: colors.border,
      }}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 10,
          backgroundColor: colors.primary50,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon size={18} color={colors.primary500} strokeWidth={2} />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="bodySMedium">{label}</Text>
        {subtitle ? (
          <Text variant="caption" color={colors.textSecondary}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <Toggle value={value} onChange={onChange} />
    </View>
  );
}

function LinkRow({
  icon: Icon,
  label,
  value,
  danger,
  last,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  value?: string;
  danger?: boolean;
  last?: boolean;
  onPress: () => void;
}) {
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

export default function StoreSettingsScreen() {
  const queryClient = useQueryClient();
  const [settings, setSettings] = useState<StoreSettingsState>({
    autoAccept: true,
    orderSound: true,
    pauseOrders: false,
  });
  const [hydrated, setHydrated] = useState(false);

  const storeQuery = useQuery({
    queryKey: ['store-profile'],
    queryFn: async () => (await api.get<Store>('/stores/mine')).data,
  });

  useEffect(() => {
    if (hydrated || !storeQuery.data) return;
    const s = storeQuery.data.settings;
    if (s) {
      setSettings({
        autoAccept: s.autoAccept !== undefined ? !!s.autoAccept : true,
        orderSound: s.orderSound !== undefined ? !!s.orderSound : true,
        pauseOrders: !!s.pauseOrders,
      });
    }
    setHydrated(true);
  }, [hydrated, storeQuery.data]);

  const updateMutation = useMutation({
    mutationFn: async (next: StoreSettingsState) =>
      (
        await api.patch<Store>('/stores/mine', {
          settings: { ...(storeQuery.data?.settings ?? {}), ...next },
        })
      ).data,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['store-profile'] });
    },
    onError: (error) => Alert.alert('Không thể lưu cài đặt', errorMessage(error)),
  });

  const toggleKey = (key: keyof StoreSettingsState) => (value: boolean) => {
    const next = { ...settings, [key]: value };
    setSettings(next);
    updateMutation.mutate(next);
  };

  const staffCount = Number(storeQuery.data?.settings?.staffCount ?? 2);

  const confirmDeleteStore = () => {
    Alert.alert(
      'Xóa tài khoản cửa hàng?',
      'Yêu cầu xóa cửa hàng cần liên hệ bộ phận đối tác FoodSave để xác minh đơn hàng và số dư còn lại.',
      [
        { text: 'Đóng', style: 'cancel' },
        {
          text: 'Liên hệ hỗ trợ',
          style: 'destructive',
          onPress: () =>
            Alert.alert('Hỗ trợ đối tác', 'Vui lòng gửi email về partner@foodsave.vn hoặc gọi 1900 1234.'),
        },
      ],
    );
  };

  return (
    <Screen
      bg={colors.bg}
      scroll
      header={<TopAppBar title="Cài đặt" />}
      contentStyle={{ paddingTop: 4, paddingBottom: 24, gap: 12 }}
    >
      {storeQuery.isLoading ? <Loading style={{ minHeight: 200 }} /> : null}
      {storeQuery.isError ? (
        <Card style={{ alignItems: 'center', gap: 12, paddingVertical: 24 }}>
          <Text variant="bodyS" color={colors.error} center>
            {errorMessage(storeQuery.error)}
          </Text>
          <Button
            label="Thử lại"
            size="S"
            variant="secondary"
            full={false}
            onPress={() => storeQuery.refetch()}
          />
        </Card>
      ) : null}

      {!storeQuery.isLoading && !storeQuery.isError && storeQuery.data ? (
        <>
          <Text variant="bodySMedium" color={colors.textSecondary}>
            Đơn hàng
          </Text>

          <Card style={{ padding: 0, borderWidth: 0, overflow: 'hidden', ...shadow.card }}>
            <ToggleRow
              icon={ShoppingBag}
              label="Tự động xác nhận đơn"
              subtitle="Xác nhận ngay khi khách thanh toán"
              value={settings.autoAccept}
              onChange={toggleKey('autoAccept')}
            />
            <ToggleRow
              icon={Bell}
              label="Âm báo đơn mới"
              value={settings.orderSound}
              onChange={toggleKey('orderSound')}
            />
            <ToggleRow
              icon={Clock}
              label="Tạm ngưng nhận đơn"
              subtitle="Ẩn cửa hàng khỏi ứng dụng"
              value={settings.pauseOrders}
              last
              onChange={toggleKey('pauseOrders')}
            />
          </Card>

          <Text variant="bodySMedium" color={colors.textSecondary} style={{ marginTop: 4 }}>
            Chung
          </Text>

          <Card style={{ padding: 0, borderWidth: 0, overflow: 'hidden', ...shadow.card }}>
            <LinkRow
              icon={Globe}
              label="Ngôn ngữ"
              value="Tiếng Việt"
              onPress={() => Alert.alert('Ngôn ngữ', 'Hiện tại ứng dụng sử dụng Tiếng Việt.')}
            />
            <LinkRow
              icon={Users}
              label="Quản lý nhân viên"
              value={`${staffCount} người`}
              onPress={() =>
                Alert.alert('Quản lý nhân viên', `Hiện có ${staffCount} tài khoản nhân viên đang hoạt động (demo cục bộ).`)
              }
            />
            <LinkRow
              icon={Info}
              label="Điều khoản đối tác"
              last
              onPress={() =>
                Alert.alert(
                  'Điều khoản đối tác',
                  'Cửa hàng cam kết cung cấp thực phẩm còn hạn sử dụng, đảm bảo vệ sinh an toàn thực phẩm và giao đúng khung giờ đã đăng.',
                )
              }
            />
          </Card>

          <Card style={{ padding: 0, borderWidth: 0, overflow: 'hidden', marginTop: 4, ...shadow.card }}>
            <LinkRow
              icon={Trash2}
              label="Xóa tài khoản cửa hàng"
              danger
              last
              onPress={confirmDeleteStore}
            />
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

