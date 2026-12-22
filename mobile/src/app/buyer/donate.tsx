import { useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Modal, Platform, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronRight, Minus, Plus } from 'lucide-react-native';
import { api, errorMessage, imageUrl } from '@/api/client';
import type { Campaign, CampaignSummary, DonationResponse } from '@/api/types';
import { Button, Card, Checkbox, Chip, Footer, Input, Loading, Radio, Row, Screen, Text, TopAppBar } from '@/components/ui';
import { colors, radius } from '@/theme';
import { money } from '@/utils/format';

const QUICK_MEALS = [1, 3, 5, 10];
const PAYMENT_OPTIONS = ['Ví MoMo', 'Ví ZaloPay', 'Thẻ Visa', 'Tiền mặt'] as const;
type PaymentOption = (typeof PAYMENT_OPTIONS)[number];

export default function DonateMeals() {
  const params = useLocalSearchParams<{ campaignId?: string; meals?: string }>();
  const campaignId = typeof params.campaignId === 'string' ? params.campaignId : '';
  const initialMeals = Number(params.meals);
  const [meals, setMeals] = useState(Number.isInteger(initialMeals) && initialMeals > 0 ? initialMeals : 3);
  const [message, setMessage] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentOption>('Ví MoMo');
  const [paymentPickerOpen, setPaymentPickerOpen] = useState(false);
  const queryClient = useQueryClient();

  const campaignQuery = useQuery({
    queryKey: ['campaign', campaignId],
    enabled: !!campaignId,
    queryFn: async () => (await api.get<Campaign>(`/campaigns/${campaignId}`)).data,
  });
  const summaryQuery = useQuery({
    queryKey: ['campaigns-summary'],
    queryFn: async () => (await api.get<CampaignSummary>('/campaigns/summary')).data,
  });
  const donateMutation = useMutation({
    mutationFn: async () => (await api.post<DonationResponse>(`/campaigns/${campaignId}/donate`, {
      meals,
      message: message.trim(),
      anonymous,
    })).data,
    onSuccess: async ({ donation, campaign }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['campaigns'] }),
        queryClient.invalidateQueries({ queryKey: ['campaigns-summary'] }),
        queryClient.invalidateQueries({ queryKey: ['campaign', campaignId] }),
        queryClient.invalidateQueries({ queryKey: ['buyer-impact'] }),
        queryClient.invalidateQueries({ queryKey: ['points-history'] }),
      ]);
      router.replace({
        pathname: '/buyer/donation-success',
        params: {
          donationId: donation._id,
          campaignId: campaign._id,
          campaignTitle: campaign.title,
          meals: String(donation.meals),
          amount: String(donation.amount),
          points: String(donation.meals * 10),
        },
      });
    },
  });
  const campaign = campaignQuery.data;
  const mealPrice = summaryQuery.data?.mealPrice;
  const amount = mealPrice === undefined ? undefined : mealPrice * meals;
  const readyToDonate = !!campaign && mealPrice !== undefined && meals > 0 && !donateMutation.isPending;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen
        scroll
        header={<TopAppBar title="Quyên góp" onBack={() => router.back()} />}
        contentStyle={{ paddingTop: 4, paddingBottom: 16, gap: 14 }}
        footer={
          <Footer style={{ borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12 }}>
            <Button
              label={`Quyên góp ${amount === undefined ? '—' : money(amount)}`}
              loading={donateMutation.isPending}
              disabled={!readyToDonate}
              onPress={() => donateMutation.mutate()}
            />
          </Footer>
        }
      >
        {campaign ? (
          <Card style={{ padding: 12 }}>
            <Row gap={12}>
              <View style={{ width: 52, height: 52, borderRadius: radius.md, backgroundColor: colors.primary50, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
                {imageUrl(campaign.image) ? (
                  <Image source={{ uri: imageUrl(campaign.image) }} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
                ) : (
                  <>
                    <Text variant="captionMedium" color={colors.primary500}>Ảnh</Text>
                  </>
                )}
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="bodySMedium" numberOfLines={2}>{campaign.title}</Text>
                <Text variant="caption" color={colors.textSecondary} numberOfLines={1}>{campaign.organization ?? 'Chiến dịch cộng đồng'}</Text>
              </View>
            </Row>
          </Card>
        ) : null}

        <Card style={{ alignItems: 'center', gap: 10, paddingVertical: 16 }}>
          <Text variant="bodySMedium" color={colors.textSecondary}>Số suất ăn</Text>
          <Row gap={24}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Giảm số suất"
              disabled={meals <= 1}
              onPress={() => setMeals((count) => Math.max(1, count - 1))}
              style={{ width: 48, height: 48, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', opacity: meals <= 1 ? 0.45 : 1 }}
            >
              <Minus size={22} color={colors.text} />
            </Pressable>
            <Text variant="h1" style={{ minWidth: 36, textAlign: 'center' }}>{meals}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tăng số suất"
              onPress={() => setMeals((count) => count + 1)}
              style={{ width: 48, height: 48, borderRadius: radius.pill, backgroundColor: colors.primary500, alignItems: 'center', justifyContent: 'center' }}
            >
              <Plus size={22} color={colors.onPrimary} />
            </Pressable>
          </Row>
          <Text variant="caption" color={colors.textSecondary}>
            1 suất = {mealPrice === undefined ? 'đang cập nhật' : money(mealPrice)}
          </Text>
        </Card>

        <Row between gap={8}>
          {QUICK_MEALS.map((count) => (
            <Chip
              key={count}
              label={`${count} suất`}
              selected={meals === count}
              onPress={() => setMeals(count)}
              style={{ paddingHorizontal: 12 }}
            />
          ))}
        </Row>

        <Input
          value={message}
          onChangeText={setMessage}
          placeholder="Chúc mọi người có một bữa ăn thật ấm áp!"
          returnKeyType="done"
          maxLength={240}
        />

        <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: anonymous }} onPress={() => setAnonymous((value) => !value)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 28 }}>
          <Checkbox checked={anonymous} />
          <Text variant="bodyS">Quyên góp ẩn danh</Text>
        </Pressable>

        <Pressable accessibilityRole="button" onPress={() => setPaymentPickerOpen(true)}>
          <Card style={{ padding: 12 }}>
            <Row gap={10}>
              <View style={{ width: 32, height: 32, borderRadius: radius.sm, backgroundColor: colors.accent50, alignItems: 'center', justifyContent: 'center' }}>
                <Text variant="captionMedium" color={colors.accent500}>{paymentMethod === 'Ví MoMo' ? 'M' : paymentMethod === 'Ví ZaloPay' ? 'Z' : paymentMethod === 'Thẻ Visa' ? 'V' : '₫'}</Text>
              </View>
              <Text variant="bodySMedium" style={{ flex: 1 }}>{paymentMethod}</Text>
              <ChevronRight size={20} color={colors.textTertiary} />
            </Row>
          </Card>
        </Pressable>
        <Text variant="caption" color={colors.textTertiary}>Phương thức thanh toán chỉ lưu trong phiên này; máy chủ hiện ghi nhận trực tiếp số tiền quyên góp.</Text>

        {campaignQuery.isLoading || summaryQuery.isLoading ? <Loading style={{ minHeight: 80 }} /> : null}
        {campaignQuery.isError || summaryQuery.isError || !campaignId ? (
          <Card style={{ gap: 8, backgroundColor: colors.errorBg, borderColor: colors.errorBg }}>
            <Text variant="bodySMedium">Chưa thể tải thông tin quyên góp</Text>
            <Text variant="caption" color={colors.error}>
              {!campaignId ? 'Thiếu mã chiến dịch.' : errorMessage(campaignQuery.error ?? summaryQuery.error)}
            </Text>
            {campaignId ? <Button label="Thử lại" size="S" onPress={() => void Promise.all([campaignQuery.refetch(), summaryQuery.refetch()])} /> : null}
          </Card>
        ) : null}
        {donateMutation.isError ? (
          <Card style={{ gap: 8, backgroundColor: colors.errorBg, borderColor: colors.errorBg }}>
            <Text variant="bodySMedium">Không thể hoàn tất quyên góp</Text>
            <Text variant="caption" color={colors.error}>{errorMessage(donateMutation.error)}</Text>
            <Button label="Thử lại" size="S" onPress={() => donateMutation.mutate()} />
          </Card>
        ) : null}
      </Screen>

      <Modal visible={paymentPickerOpen} transparent animationType="slide" onRequestClose={() => setPaymentPickerOpen(false)}>
        <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: colors.overlay }}>
          <Pressable accessibilityLabel="Đóng chọn phương thức" onPress={() => setPaymentPickerOpen(false)} style={{ flex: 1 }} />
          <Card style={{ borderBottomLeftRadius: 0, borderBottomRightRadius: 0, gap: 12, paddingBottom: 24 }}>
            <Text variant="h3">Phương thức thanh toán</Text>
            {PAYMENT_OPTIONS.map((option) => (
              <Pressable key={option} onPress={() => { setPaymentMethod(option); setPaymentPickerOpen(false); }} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text variant="bodyS">{option}</Text>
                <Radio checked={paymentMethod === option} />
              </Pressable>
            ))}
            <Text variant="caption" color={colors.textTertiary}>Lựa chọn này chưa được gửi tới máy chủ.</Text>
            <Button label="Đóng" variant="secondary" onPress={() => setPaymentPickerOpen(false)} />
          </Card>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}
