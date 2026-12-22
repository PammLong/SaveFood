import { useMemo } from 'react';
import { Alert, Pressable, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, Gift, Leaf, ShoppingBag, Store as StoreIcon } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { AppNotification } from '@/api/types';
import { Button, Card, Loading, Row, Screen, Text, TopAppBar } from '@/components/ui';
import { colors, radius } from '@/theme';

function notificationIcon(type: string) {
  if (type === 'order') return ShoppingBag;
  if (type === 'impact') return Leaf;
  if (type === 'promo') return Gift;
  if (type === 'task') return StoreIcon;
  return Bell;
}

function timeGroup(date: string) {
  const now = new Date();
  const itemDate = new Date(date);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const itemDay = new Date(itemDate.getFullYear(), itemDate.getMonth(), itemDate.getDate()).getTime();
  if (itemDay === today) return 'Hôm nay';
  if (itemDay === today - 86400000) return 'Hôm qua';
  return 'Trước đó';
}

export default function BuyerNotifications() {
  const queryClient = useQueryClient();
  const notificationsQuery = useQuery({
    queryKey: ['buyer-notifications'],
    queryFn: async () => (await api.get<AppNotification[]>('/users/me/notifications')).data,
  });
  const markOne = useMutation({
    mutationFn: async (id: string) => api.patch(`/users/me/notifications/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['buyer-notifications'] }),
    onError: (error) => Alert.alert('Không thể cập nhật thông báo', errorMessage(error)),
  });
  const markAll = useMutation({
    mutationFn: async () => api.post('/users/me/notifications/read-all'),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['buyer-notifications'] }),
    onError: (error) => Alert.alert('Không thể cập nhật thông báo', errorMessage(error)),
  });
  const groups = useMemo(() => {
    const result = new Map<string, AppNotification[]>();
    for (const notification of notificationsQuery.data ?? []) {
      const label = timeGroup(notification.createdAt);
      result.set(label, [...(result.get(label) ?? []), notification]);
    }
    return Array.from(result.entries());
  }, [notificationsQuery.data]);
  const openNotification = (notification: AppNotification) => {
    if (!notification.read) markOne.mutate(notification._id);
    if (notification.type === 'order') router.push('/buyer/orders');
    else if (notification.type === 'impact') router.push('/buyer/impact');
    else if (notification.type === 'task') router.push('/buyer/map');
    else router.push('/buyer/home');
  };
  const unreadCount = (notificationsQuery.data ?? []).filter((notification) => !notification.read).length;

  return (
    <Screen
      scroll
      contentStyle={{ paddingBottom: 24, gap: 14 }}
      header={<TopAppBar title="Thông báo" onBack={() => router.back()} right={unreadCount ? <Pressable onPress={() => markAll.mutate()}><Text variant="captionMedium" color={colors.primary500}>Đọc tất cả</Text></Pressable> : undefined} />}
      refreshControl={<RefreshControl refreshing={notificationsQuery.isRefetching} onRefresh={() => notificationsQuery.refetch()} tintColor={colors.primary500} colors={[colors.primary500]} />}
    >
      {notificationsQuery.isLoading ? <Loading style={{ minHeight: 180 }} /> : null}
      {notificationsQuery.isError ? (
        <Card style={{ alignItems: 'center', gap: 10 }}>
          <Text variant="bodyS" color={colors.error} center>{errorMessage(notificationsQuery.error)}</Text>
          <Button label="Thử lại" size="S" variant="secondary" onPress={() => notificationsQuery.refetch()} />
        </Card>
      ) : null}
      {notificationsQuery.data?.length === 0 ? (
        <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 28 }}>
          <Bell size={30} color={colors.primary500} />
          <Text variant="bodySMedium">Bạn đã cập nhật mọi thứ</Text>
          <Text variant="caption" color={colors.textSecondary} center>Thông báo mới sẽ xuất hiện tại đây.</Text>
        </Card>
      ) : null}
      {groups.map(([group, items]) => (
        <View key={group} style={{ gap: 8 }}>
          <Text variant="h3">{group}</Text>
          {items.map((item) => {
            const Icon = notificationIcon(item.type);
            return (
              <Pressable key={item._id} onPress={() => openNotification(item)}>
                <Card style={{ flexDirection: 'row', gap: 12, padding: 12, backgroundColor: item.read ? colors.surface : colors.primary50, borderColor: item.read ? colors.border : colors.primary50 }}>
                  <View style={{ width: 42, height: 42, borderRadius: radius.pill, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}><Icon size={20} color={colors.primary500} /></View>
                  <View style={{ flex: 1, gap: 3 }}>
                    <Row between gap={6}>
                      <Text variant="bodySMedium" style={{ flex: 1 }}>{item.title}</Text>
                      {!item.read ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary500 }} /> : null}
                    </Row>
                    <Text variant="caption" color={colors.textSecondary}>{item.body}</Text>
                    <Text variant="caption" color={colors.textTertiary}>{new Date(item.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</Text>
                  </View>
                </Card>
              </Pressable>
            );
          })}
        </View>
      ))}
    </Screen>
  );
}
