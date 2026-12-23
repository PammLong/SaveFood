import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { HandHeart } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { Bag, Campaign } from '@/api/types';
import { Button, Card, Checkbox, Chip, Footer, Loading, Radio, Row, Screen, Text, TopAppBar } from '@/components/ui';
import { colors, radius, shadow } from '@/theme';

type SurplusItem = { id: string; title: string; qtyLabel: string; meals: number };
type CampaignOption = { _id: string; title: string; subtitle: string; organization?: string; location?: string; isDemo?: boolean };

const FALLBACK_ITEMS: SurplusItem[] = [
  { id: 'demo-1', title: 'Túi bất ngờ bánh ngọt', qtyLabel: '3 túi', meals: 6 },
  { id: 'demo-2', title: 'Túi bánh mì hoa cúc', qtyLabel: '1 túi', meals: 2 },
  { id: 'demo-3', title: 'Bánh mì que (lẻ)', qtyLabel: '12 cái', meals: 4 },
];

const FALLBACK_CAMPAIGNS: CampaignOption[] = [
  { _id: 'camp-1', title: 'Bữa tối ấm Sơn Trà', subtitle: 'Quỹ Bếp Yêu Thương · 1,2 km', organization: 'Quỹ Bếp Yêu Thương', location: 'Sơn Trà, Đà Nẵng', isDemo: true },
  { _id: 'camp-2', title: 'Mái ấm Hoa Hồng', subtitle: 'Thanh Khê · 2,8 km', organization: 'Mái ấm Hoa Hồng', location: 'Thanh Khê, Đà Nẵng', isDemo: true },
];

const PICKUP_SLOTS = ['21:15', '21:45', '22:15'] as const;

export default function StoreDonateSurplusScreen() {
  const queryClient = useQueryClient();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>('');
  const [pickupTime, setPickupTime] = useState<string>(PICKUP_SLOTS[0]);
  const [initialized, setInitialized] = useState(false);

  const bagsQuery = useQuery({
    queryKey: ['store-bags'],
    queryFn: async () => (await api.get<Bag[]>('/stores/mine/bags')).data,
  });

  const campaignsQuery = useQuery({
    queryKey: ['campaigns'],
    queryFn: async () => (await api.get<Campaign[]>('/campaigns')).data,
  });

  const items: SurplusItem[] = useMemo(() => {
    const activeStock = (bagsQuery.data ?? []).filter((b) => b.quantity > 0);
    if (activeStock.length > 0) {
      return activeStock.map((b) => ({
        id: b._id,
        title: b.title,
        qtyLabel: `${b.quantity} túi`,
        meals: b.quantity * 2,
      }));
    }
    return FALLBACK_ITEMS;
  }, [bagsQuery.data]);

  const campaigns: CampaignOption[] = useMemo(() => {
    const real = campaignsQuery.data ?? [];
    if (real.length > 0) {
      return real.slice(0, 3).map((c) => ({
        _id: c._id,
        title: c.title,
        subtitle: [c.organization, c.location].filter(Boolean).join(' · ') || 'Chiến dịch cộng đồng',
        organization: c.organization,
        location: c.location,
      }));
    }
    return FALLBACK_CAMPAIGNS;
  }, [campaignsQuery.data]);

  useEffect(() => {
    if (
      initialized ||
      bagsQuery.isLoading ||
      campaignsQuery.isLoading ||
      bagsQuery.isError ||
      campaignsQuery.isError
    ) return;
    setSelectedIds(items.slice(0, 2).map((item) => item.id));
    setSelectedCampaignId(campaigns[0]?._id ?? '');
    setInitialized(true);
  }, [initialized, bagsQuery.isLoading, campaignsQuery.isLoading, items, campaigns]);

  const toggleItem = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const createTaskMutation = useMutation({
    mutationFn: async () => {
      const chosenItems = items.filter((item) => selectedIds.includes(item.id));
      const chosenCampaign = campaigns.find((c) => c._id === selectedCampaignId);
      const meals = chosenItems.reduce((sum, i) => sum + i.meals, 0);
      const itemsText = chosenItems.map((i) => `${i.title} (${i.qtyLabel})`).join(', ');

      await api.post('/tasks', {
        ...(chosenCampaign && !chosenCampaign.isDemo ? { campaignId: chosenCampaign._id } : {}),
        title: `Nhận đồ ăn dư cho ${chosenCampaign?.title ?? 'chiến dịch cộng đồng'}`,
        items: itemsText,
        meals: Math.max(1, meals),
        pickupTime,
        toName: chosenCampaign?.organization ?? chosenCampaign?.title,
        toAddress: chosenCampaign?.location,
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['volunteer-tasks'] });
      Alert.alert(
        'Đã gửi yêu cầu',
        `Tình nguyện viên quanh bạn đã nhận được thông báo lấy đồ lúc ${pickupTime}.`,
        [{ text: 'Về trang chủ', onPress: () => router.replace('/store/dashboard') }],
      );
    },
    onError: (error) => Alert.alert('Không gửi được yêu cầu', errorMessage(error)),
  });

  const submit = () => {
    if (selectedIds.length === 0) {
      Alert.alert('Chưa chọn món', 'Vui lòng chọn ít nhất 1 món còn dư để quyên góp.');
      return;
    }
    if (!selectedCampaignId) {
      Alert.alert('Chưa chọn chiến dịch', 'Vui lòng chọn chiến dịch nhận đồ ăn.');
      return;
    }
    createTaskMutation.mutate();
  };

  const isLoading = bagsQuery.isLoading || campaignsQuery.isLoading;
  const isError = bagsQuery.isError || campaignsQuery.isError;
  const refresh = () => Promise.all([bagsQuery.refetch(), campaignsQuery.refetch()]);

  return (
    <Screen
      bg={colors.bg}
      scroll
      header={<TopAppBar title="Quyên góp đồ ăn dư" />}
      contentStyle={{ paddingTop: 4, paddingBottom: 16, gap: 14 }}
      refreshControl={
        <RefreshControl
          refreshing={bagsQuery.isRefetching || campaignsQuery.isRefetching}
          onRefresh={refresh}
          tintColor={colors.primary500}
          colors={[colors.primary500]}
        />
      }
      footer={
        <Footer style={{ backgroundColor: colors.bg, paddingBottom: 12 }}>
          <Button
            label="Gửi yêu cầu nhận đồ"
            loading={createTaskMutation.isPending}
            disabled={isLoading || isError}
            onPress={submit}
          />
        </Footer>
      }
    >
      <Row
        gap={12}
        style={{
          backgroundColor: colors.accent50,
          borderRadius: radius.lg,
          padding: 14,
        }}
      >
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: colors.accent500,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <HandHeart size={24} color={colors.onPrimary} strokeWidth={2} />
        </View>
        <Text variant="bodyS" style={{ flex: 1 }}>
          Đồ ăn chưa bán hết sau giờ đóng cửa sẽ được tình nguyện viên mang đến người khó khăn.
        </Text>
      </Row>

      {isLoading ? <Loading style={{ minHeight: 180 }} /> : null}
      {isError ? (
        <Card style={{ alignItems: 'center', gap: 12, paddingVertical: 24 }}>
          <Text variant="bodyS" color={colors.error} center>
            {errorMessage(bagsQuery.error ?? campaignsQuery.error)}
          </Text>
          <Button
            label="Thử lại"
            size="S"
            variant="secondary"
            full={false}
            onPress={refresh}
          />
        </Card>
      ) : null}

      {!isLoading && !isError ? (
        <>
          <Text variant="h3">Chọn món còn dư</Text>

          <Card style={{ padding: 0, borderWidth: 0, overflow: 'hidden', ...shadow.card }}>
            {items.map((item, idx) => {
              const checked = selectedIds.includes(item.id);
              return (
                <Pressable
                  key={item.id}
                  onPress={() => toggleItem(item.id)}
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    paddingHorizontal: 14,
                    paddingVertical: 13,
                    borderBottomWidth: idx === items.length - 1 ? 0 : 1,
                    borderBottomColor: colors.border,
                    backgroundColor: pressed ? colors.bg : colors.surface,
                  })}
                >
                  <Checkbox checked={checked} onPress={() => toggleItem(item.id)} />
                  <Text variant="bodyS" style={{ flex: 1 }} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text variant="bodyS" color={colors.textSecondary}>
                    {item.qtyLabel}
                  </Text>
                </Pressable>
              );
            })}
          </Card>

          <Text variant="h3">Chiến dịch nhận</Text>

          <View style={{ gap: 12 }}>
            {campaigns.map((camp) => {
              const selected = selectedCampaignId === camp._id;
              return (
                <Pressable
                  key={camp._id}
                  onPress={() => setSelectedCampaignId(camp._id)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    padding: 14,
                    borderRadius: radius.lg,
                    borderWidth: selected ? 1.5 : 1,
                    borderColor: selected ? colors.primary500 : colors.border,
                    backgroundColor: selected ? colors.primary50 : colors.surface,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text variant="bodySMedium">{camp.title}</Text>
                    <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>
                      {camp.subtitle}
                    </Text>
                  </View>
                  <Radio checked={selected} />
                </Pressable>
              );
            })}
          </View>

          <Row gap={8} style={{ flexWrap: 'wrap' }}>
            <Text variant="bodyS" color={colors.textSecondary}>
              TNV đến lấy:
            </Text>
            {PICKUP_SLOTS.map((slot) => (
              <Chip
                key={slot}
                label={slot}
                selected={pickupTime === slot}
                style={{ paddingHorizontal: 14, height: 36 }}
                onPress={() => setPickupTime(slot)}
              />
            ))}
          </Row>
        </>
      ) : null}
    </Screen>
  );
}

