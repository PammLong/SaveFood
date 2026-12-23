import { Alert, Share, View } from 'react-native';
import { router } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { Check, Copy, Gift, Share2, UserPlus } from 'lucide-react-native';
import { Button, Card, Footer, Screen, Text, TopAppBar } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { colors, radius } from '@/theme';

const REWARD_POINTS = 200;

export default function ReferFriends() {
  const { user } = useAuth();
  const referralCode = user?.referralCode?.trim();

  const copyCode = async () => {
    if (!referralCode) return;
    try {
      await Clipboard.setStringAsync(referralCode);
      Alert.alert('Đã sao chép', 'Mã mời đã được sao chép vào bộ nhớ tạm.');
    } catch (error) {
      Alert.alert('Không thể sao chép', error instanceof Error ? error.message : 'Đã có lỗi xảy ra');
    }
  };

  const shareCode = async () => {
    if (!referralCode) return;
    try {
      await Share.share({
        message: `Tham gia FoodSave cùng mình nhé! Dùng mã mời ${referralCode} để cùng giải cứu thực phẩm.`,
      });
    } catch (error) {
      Alert.alert('Không thể chia sẻ', error instanceof Error ? error.message : 'Đã có lỗi xảy ra');
    }
  };

  return (
    <Screen
      scroll
      contentStyle={{ paddingTop: 8, paddingBottom: 24, gap: 18 }}
      header={<TopAppBar title="Giới thiệu bạn bè" onBack={() => router.back()} />}
      footer={
        <Footer style={{ backgroundColor: colors.bg }}>
          <Button label="Chia sẻ mã mời" icon={Share2} onPress={shareCode} disabled={!referralCode} />
        </Footer>
      }
    >
      <View style={{ alignItems: 'center', gap: 8, paddingVertical: 6 }}>
        <View style={{ width: 68, height: 68, borderRadius: radius.pill, backgroundColor: colors.accent50, alignItems: 'center', justifyContent: 'center' }}>
          <Gift size={32} color={colors.accent500} />
        </View>
        <Text variant="h2" center>Mời bạn cùng giải cứu thực phẩm</Text>
        <Text variant="bodyS" color={colors.textSecondary} center>
          Chia sẻ FoodSave với bạn bè và cùng lan tỏa thói quen xanh.
        </Text>
      </View>

      <Card style={{ gap: 14, backgroundColor: colors.primary50, borderColor: colors.primary50 }}>
        <View style={{ alignItems: 'center', gap: 5 }}>
          <Text variant="captionMedium" color={colors.primary700}>MÃ GIỚI THIỆU CỦA BẠN</Text>
          <Text variant="h2" color={colors.primary700} style={{ letterSpacing: 2 }}>
            {referralCode || 'Chưa có mã mời'}
          </Text>
        </View>
        <Button
          label="Sao chép mã mời"
          variant="secondary"
          icon={Copy}
          onPress={copyCode}
          disabled={!referralCode}
        />
      </Card>

      <View style={{ gap: 10 }}>
        <Text variant="h3">Cách nhận thưởng</Text>
        <Card style={{ gap: 14 }}>
          {[
            { number: '1', title: 'Chia sẻ mã mời', detail: 'Gửi mã của bạn cho bạn bè.', icon: Share2 },
            { number: '2', title: 'Bạn bè tham gia', detail: 'Bạn bè đăng ký tài khoản bằng mã mời.', icon: UserPlus },
            { number: '3', title: 'Cùng nhận điểm', detail: `Mỗi người có thể nhận ${REWARD_POINTS} điểm sau khi bạn bè giải cứu túi đầu tiên.`, icon: Check },
          ].map(({ number, title, detail, icon: Icon }, index) => (
            <View key={number} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 38, height: 38, borderRadius: radius.pill, backgroundColor: colors.primary50, alignItems: 'center', justifyContent: 'center' }}>
                <Icon size={18} color={colors.primary700} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="bodySMedium">{title}</Text>
                <Text variant="caption" color={colors.textSecondary}>{detail}</Text>
              </View>
              <Text variant="captionMedium" color={colors.textTertiary}>0{index + 1}</Text>
            </View>
          ))}
        </Card>
      </View>

      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 44, height: 44, borderRadius: radius.md, backgroundColor: colors.accent50, alignItems: 'center', justifyContent: 'center' }}>
          <Gift size={21} color={colors.accent500} />
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Text variant="bodySMedium">Lượt mời: 0 (demo)</Text>
          <Text variant="caption" color={colors.textSecondary}>Máy chủ chưa cung cấp số người được mời.</Text>
        </View>
        <Text variant="bodySMedium" color={colors.accent500}>+0 điểm demo</Text>
      </Card>

      <Text variant="caption" color={colors.textTertiary} center>
        Mã mời lấy từ hồ sơ tài khoản. Theo dõi lượt mời và cộng điểm chưa có API; số liệu trên chỉ là trạng thái demo.
      </Text>
    </Screen>
  );
}
