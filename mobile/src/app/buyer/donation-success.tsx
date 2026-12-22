import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Camera, CircleCheck, Coins, HeartHandshake } from 'lucide-react-native';
import { Button, Card, Divider, Footer, Row, Screen, Text } from '@/components/ui';
import { colors, radius } from '@/theme';
import { money } from '@/utils/format';

function safeNumber(value?: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

export default function DonationSuccess() {
  const params = useLocalSearchParams<{
    donationId?: string;
    campaignId?: string;
    campaignTitle?: string;
    meals?: string;
    amount?: string;
    points?: string;
  }>();
  const donationId = typeof params.donationId === 'string' ? params.donationId : '';
  const campaignId = typeof params.campaignId === 'string' ? params.campaignId : '';
  const campaignTitle = typeof params.campaignTitle === 'string' ? params.campaignTitle : 'Chiến dịch cộng đồng';
  const meals = safeNumber(typeof params.meals === 'string' ? params.meals : undefined);
  const amount = safeNumber(typeof params.amount === 'string' ? params.amount : undefined);
  const points = safeNumber(typeof params.points === 'string' ? params.points : undefined);
  const donationCode = donationId ? `#QG${donationId.slice(-6).toUpperCase()}` : '—';
  const shareText = `Tôi vừa quyên góp ${meals} suất ăn cho chiến dịch "${campaignTitle}" trên FoodSave. Cùng chia sẻ yêu thương nhé!`;

  return (
    <Screen
      scroll
      edges={['bottom']}
      contentStyle={{ alignItems: 'center', paddingTop: 32, paddingBottom: 16, gap: 14 }}
      footer={
        <Footer>
          <Button
            label="Chia sẻ để lan tỏa"
            onPress={() => router.push({
              pathname: '/buyer/impact-share',
              params: {
                shareTitle: 'Cảm ơn tấm lòng của bạn!',
                shareSubtitle: `${meals} suất ăn đã được gửi tới chiến dịch ${campaignTitle}.`,
                shareText,
              },
            })}
          />
          <Button label="Về trang chủ" variant="secondary" onPress={() => router.replace('/buyer/home')} />
        </Footer>
      }
    >
      <View style={{ width: 170, height: 170, borderRadius: radius.pill, backgroundColor: colors.accent50, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 110, height: 110, borderRadius: radius.pill, backgroundColor: colors.accent500, alignItems: 'center', justifyContent: 'center' }}>
          <HeartHandshake size={58} color={colors.onPrimary} />
          <CircleCheck size={23} color={colors.onPrimary} style={{ position: 'absolute', right: 10, bottom: 10 }} />
        </View>
      </View>

      <Text variant="h1" center>Cảm ơn tấm lòng của bạn!</Text>
      <Text variant="body" color={colors.textSecondary} center>
        {meals > 0
          ? `${meals} suất ăn của bạn đã được gửi tới chiến dịch ${campaignTitle}.`
          : 'Khoản quyên góp của bạn đã được ghi nhận.'}
      </Text>

      <Card style={{ alignSelf: 'stretch', gap: 10, backgroundColor: colors.bg, borderColor: colors.bg }}>
        <Row between gap={8}>
          <Text variant="bodyS" color={colors.textSecondary}>Mã giao dịch</Text>
          <Text variant="bodySMedium">{donationCode}</Text>
        </Row>
        <Row between gap={8}>
          <Text variant="bodyS" color={colors.textSecondary}>Chiến dịch</Text>
          <Text variant="bodySMedium" numberOfLines={1} style={{ flexShrink: 1, textAlign: 'right' }}>{campaignTitle}</Text>
        </Row>
        <Row between gap={8}>
          <Text variant="bodyS" color={colors.textSecondary}>Số suất</Text>
          <Text variant="bodySMedium">{meals} suất · {money(amount)}</Text>
        </Row>
        <Divider />
        <Row between gap={8}>
          <Row gap={6}>
            <Coins size={18} color={colors.accent500} />
            <Text variant="bodyS" color={colors.textSecondary}>Bạn nhận được</Text>
          </Row>
          <Text variant="bodySMedium" color={colors.accent500}>+{points} điểm</Text>
        </Row>
      </Card>

      <Row gap={8} style={{ alignSelf: 'stretch', alignItems: 'flex-start' }}>
        <Camera size={19} color={colors.primary500} />
        <Text variant="bodyS" color={colors.primary700} style={{ flex: 1 }}>
          Bạn sẽ nhận thông báo khi chiến dịch có cập nhật. API hiện chưa cung cấp ảnh trao quà.
        </Text>
      </Row>
      {!donationId || !campaignId ? (
        <Text variant="caption" color={colors.textTertiary} center>Thiếu mã quyên góp hoặc chiến dịch; vui lòng kiểm tra lịch sử để xác nhận.</Text>
      ) : null}
    </Screen>
  );
}
