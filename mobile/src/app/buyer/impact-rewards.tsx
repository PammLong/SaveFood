import { useMemo, useState } from 'react';
import { Alert, Image, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Gift, History } from 'lucide-react-native';
import { api, errorMessage } from '@/api/client';
import type { ImpactReward, PointHistory, RewardRedemption } from '@/api/types';
import { Button, Card, Chip, Loading, Row, Screen, Text, TopAppBar } from '@/components/ui';
import { rewardCategory } from '@/utils/impact';
import { colors, radius } from '@/theme';

const CATEGORIES = ['Tất cả', 'Voucher', 'Quà tặng xanh', 'Quà tặng'] as const;
type Category = (typeof CATEGORIES)[number];

export default function ImpactRewards() {
  const [category, setCategory] = useState<Category>('Tất cả');
  const queryClient = useQueryClient();
  const rewardsQuery = useQuery({
    queryKey: ['impact-rewards'],
    queryFn: async () => (await api.get<ImpactReward[]>('/impact/rewards')).data,
  });
  const pointsQuery = useQuery({
    queryKey: ['points-history'],
    queryFn: async () => (await api.get<PointHistory>('/users/me/points')).data,
  });
  const redeemMutation = useMutation({
    mutationFn: async (rewardId: string) => (await api.post<RewardRedemption>(`/impact/rewards/${rewardId}/redeem`)).data,
    onSuccess: async (redemption) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['impact-rewards'] }),
        queryClient.invalidateQueries({ queryKey: ['points-history'] }),
        queryClient.invalidateQueries({ queryKey: ['buyer-impact'] }),
      ]);
      Alert.alert('Đổi quà thành công', `Mã nhận quà: ${redemption.code}\nSố dư còn lại: ${redemption.points.toLocaleString('vi-VN')} điểm`);
    },
    onError: (error) => Alert.alert('Không thể đổi quà', errorMessage(error)),
  });
  const rewards = useMemo(
    () => (rewardsQuery.data ?? []).filter((reward) => category === 'Tất cả' || rewardCategory(reward.title, reward.partner) === category),
    [category, rewardsQuery.data],
  );
  const refresh = () => void Promise.all([rewardsQuery.refetch(), pointsQuery.refetch()]);

  return (
    <Screen
      scroll
      header={<TopAppBar title="Đổi điểm lấy quà" onBack={() => router.back()} />}
      contentStyle={{ paddingTop: 4, paddingBottom: 24, gap: 14 }}
      refreshControl={<RefreshControl refreshing={rewardsQuery.isRefetching || pointsQuery.isRefetching} onRefresh={refresh} tintColor={colors.primary500} />}
    >
      <Card style={{ gap: 10, backgroundColor: colors.accent500, borderColor: colors.accent500 }}>
        <Row between gap={12}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text variant="caption" color={colors.onPrimary}>Điểm FoodSave của bạn</Text>
            <Text variant="h1" color={colors.onPrimary}>{(pointsQuery.data?.points ?? 0).toLocaleString('vi-VN')} điểm</Text>
          </View>
          <Button label="Lịch sử" size="S" full={false} variant="secondary" icon={History} style={{ borderColor: colors.onPrimary, paddingHorizontal: 9 }} onPress={() => router.push('/buyer/points-history')} />
        </Row>
      </Card>
      <View style={{ gap: 8 }}>
        <Text variant="bodySMedium">Danh mục quà tặng</Text>
        <Row gap={8}>
          {CATEGORIES.map((item) => (
            <Chip key={item} label={item} selected={category === item} onPress={() => setCategory(item)} style={{ paddingHorizontal: 10 }} />
          ))}
        </Row>
      </View>
      {rewardsQuery.isLoading ? <Loading style={{ minHeight: 150 }} /> : null}
      {(rewardsQuery.isError || pointsQuery.isError) ? (
        <Card style={{ gap: 8, alignItems: 'center' }}>
          <Text variant="caption" color={colors.error} center>{errorMessage(rewardsQuery.error ?? pointsQuery.error)}</Text>
          <Button label="Thử lại" size="S" onPress={refresh} />
        </Card>
      ) : null}
      {rewardsQuery.data && rewards.length === 0 ? (
        <Card style={{ alignItems: 'center', gap: 6, paddingVertical: 24 }}>
          <Gift size={28} color={colors.primary500} />
          <Text variant="bodySMedium">Chưa có phần quà trong danh mục này</Text>
        </Card>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 }}>
        {rewards.map((reward) => {
          const canRedeem = reward.stock > 0 && (pointsQuery.data?.points ?? 0) >= reward.cost;
          return (
            <Card key={reward._id} style={{ width: '48.5%', minHeight: 212, justifyContent: 'space-between', gap: 8, padding: 12 }}>
              <View style={{ height: 78, borderRadius: radius.md, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                {reward.image ? (
                  <Image source={{ uri: reward.image }} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
                ) : (
                  <Gift size={34} color={colors.primary500} />
                )}
              </View>
              <View style={{ gap: 3 }}>
                <Text variant="bodySMedium" numberOfLines={2}>{reward.title}</Text>
                {reward.partner ? <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>{reward.partner}</Text> : null}
                <Text variant="captionMedium" color={colors.accent500}>{reward.cost.toLocaleString('vi-VN')} điểm</Text>
                <Text variant="caption" color={colors.textTertiary}>Còn {reward.stock} phần</Text>
              </View>
              <Button
                label={reward.stock <= 0 ? 'Hết quà' : canRedeem ? 'Đổi quà' : 'Chưa đủ điểm'}
                size="S"
                disabled={!canRedeem || redeemMutation.isPending}
                loading={redeemMutation.isPending && redeemMutation.variables === reward._id}
                onPress={() => redeemMutation.mutate(reward._id)}
              />
            </Card>
          );
        })}
      </View>
      <Card style={{ backgroundColor: colors.infoBg, borderColor: colors.infoBg }}>
        <Text variant="caption" color={colors.textSecondary}>Danh sách quà, số điểm và tồn kho lấy từ máy chủ. Ảnh quà hiện dùng minh họa chung khi API không có ảnh.</Text>
      </Card>
    </Screen>
  );
}
