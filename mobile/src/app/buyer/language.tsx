import { useEffect, useState } from 'react';
import { Alert, Pressable, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { Check } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { User } from '@/api/types';
import { Button, Card, Footer, Loading, Screen, Text, TopAppBar } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { colors, radius } from '@/theme';
import { useMutation } from '@tanstack/react-query';

const LANGUAGES = [
  { code: 'vi', title: 'Tiếng Việt', subtitle: 'Vietnamese', badge: 'VN' },
  { code: 'en', title: 'English', subtitle: 'Tiếng Anh', badge: 'EN' },
  { code: 'ko', title: '한국어', subtitle: 'Tiếng Hàn', badge: 'KO' },
  { code: 'fr', title: 'Français', subtitle: 'Tiếng Pháp', badge: 'FR' },
];

export default function LanguageSettings() {
  const { user, ready, refresh, setUser } = useAuth();
  const [selected, setSelected] = useState(user?.language ?? 'vi');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    setSelected(user?.language ?? 'vi');
  }, [user?.language]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.patch<{ user: User }>('/users/me', { language: selected });
      return data.user;
    },
    onSuccess: (updatedUser) => {
      setUser(updatedUser);
      Alert.alert('Đã lưu ngôn ngữ', 'Giao diện hiện vẫn hiển thị tiếng Việt; bản dịch các ngôn ngữ khác chưa được tích hợp.');
    },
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
      contentStyle={{ paddingTop: 8, paddingBottom: 24, gap: 16 }}
      header={<TopAppBar title="Ngôn ngữ" onBack={() => router.back()} />}
      footer={
        <Footer style={{ borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.bg }}>
          <Button label="Áp dụng" onPress={() => saveMutation.mutate()} loading={saveMutation.isPending} disabled={!user} />
        </Footer>
      }
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary500} colors={[colors.primary500]} />
      }
    >
      <Text variant="bodyS" color={colors.textSecondary}>Chọn ngôn ngữ bạn muốn sử dụng trong ứng dụng.</Text>
      <View style={{ gap: 10 }}>
        {LANGUAGES.map((language) => {
          const active = selected === language.code;
          return (
            <Pressable key={language.code} onPress={() => setSelected(language.code)}>
              <Card style={{ padding: 14, borderColor: active ? colors.primary500 : colors.border, backgroundColor: active ? colors.primary50 : colors.surface }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{ width: 42, height: 42, borderRadius: radius.pill, backgroundColor: active ? colors.surface : colors.bg, alignItems: 'center', justifyContent: 'center' }}>
                    <Text variant="captionMedium" color={colors.primary700}>{language.badge}</Text>
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text variant="bodySMedium">{language.title}</Text>
                    <Text variant="caption" color={colors.textSecondary}>{language.subtitle}</Text>
                  </View>
                  {active ? <Check size={21} color={colors.primary500} /> : null}
                </View>
              </Card>
            </Pressable>
          );
        })}
      </View>
      {saveMutation.isError ? <Text variant="caption" color={colors.error}>{errorMessage(saveMutation.error)}</Text> : null}
      {!user ? <Text variant="bodyS">Vui lòng đăng nhập để lưu tùy chọn.</Text> : null}
    </Screen>
  );
}
