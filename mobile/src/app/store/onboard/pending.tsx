import { Alert, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Check, Clock3 } from 'lucide-react-native';
import { Button, Card, Footer, Screen, Text } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { colors, radius } from '@/theme';
import { dateVN, timeVN } from '@/utils/format';

function TimelineStep({
  title,
  detail,
  state,
  last,
}: {
  title: string;
  detail: string;
  state: 'done' | 'current' | 'future';
  last?: boolean;
}) {
  const active = state !== 'future';
  return (
    <View style={{ flexDirection: 'row', gap: 12, minHeight: last ? 38 : 48 }}>
      <View style={{ width: 22, alignItems: 'center' }}>
        <View
          style={{
            width: 22,
            height: 22,
            borderRadius: radius.pill,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: state === 'done' ? colors.primary500 : state === 'current' ? colors.accent50 : colors.surface,
            borderWidth: state === 'done' ? 0 : 2,
            borderColor: state === 'current' ? colors.accent500 : colors.border,
          }}
        >
          {state === 'done' ? <Check size={14} color={colors.onPrimary} strokeWidth={3} /> : null}
        </View>
        {!last ? <View style={{ flex: 1, width: 2, minHeight: 24, backgroundColor: state === 'done' ? colors.primary500 : colors.border }} /> : null}
      </View>
      <View style={{ flex: 1, gap: 1, paddingBottom: last ? 0 : 8 }}>
        <Text variant="bodySMedium" color={active ? colors.text : colors.textTertiary}>{title}</Text>
        <Text variant="caption" color={state === 'current' ? colors.accent500 : colors.textSecondary}>{detail}</Text>
      </View>
    </View>
  );
}

export default function StoreReviewPending() {
  const { store } = useAuth();
  const { submittedAt } = useLocalSearchParams<{ submittedAt?: string }>();
  const timestamp = typeof submittedAt === 'string' ? submittedAt : undefined;
  const timeLabel = timestamp ? `${dateVN(timestamp)} · ${timeVN(timestamp)}` : 'Thông tin cửa hàng đã được gửi';

  const openDashboard = () => router.replace('/store/dashboard');

  const showGuide = () => {
    Alert.alert(
      'Hướng dẫn cho đối tác',
      'Sau khi hồ sơ được duyệt, bạn có thể tạo túi bất ngờ, theo dõi đơn và cập nhật giờ hoạt động trong ứng dụng.',
      [
        { text: 'Đóng', style: 'cancel' },
        { text: 'Vào tổng quan', onPress: openDashboard },
      ],
    );
  };

  const contactSupport = () => {
    Alert.alert(
      'Liên hệ hỗ trợ',
      'Kênh hỗ trợ trực tiếp chưa được cấu hình trong bản demo.',
      [
        { text: 'Đóng', style: 'cancel' },
        { text: 'Vào tổng quan', onPress: openDashboard },
      ],
    );
  };

  return (
    <Screen
      scroll
      contentStyle={{ alignItems: 'center', paddingTop: 32, paddingBottom: 20, gap: 14 }}
      footer={
        <Footer style={{ backgroundColor: colors.surface }}>
          <Button label="Xem hướng dẫn cho đối tác" onPress={showGuide} />
          <Button label="Liên hệ hỗ trợ" variant="secondary" onPress={contactSupport} />
        </Footer>
      }
    >
      <View style={{ width: 170, height: 170, borderRadius: radius.pill, backgroundColor: colors.accent50, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 110, height: 110, borderRadius: 55, backgroundColor: colors.accent500, alignItems: 'center', justifyContent: 'center' }}>
          <Clock3 size={58} color={colors.onPrimary} strokeWidth={2} />
        </View>
      </View>

      <Text variant="h1" center>Hồ sơ đang được xét duyệt</Text>
      <Text variant="body" color={colors.textSecondary} center>
        FoodSave sẽ kiểm tra hồ sơ của {store?.name || 'cửa hàng của bạn'} trong vòng 24–48 giờ. Trạng thái xét duyệt trong màn hình này là mô phỏng.
      </Text>

      <Card style={{ width: '100%', backgroundColor: colors.bg, borderColor: colors.bg, padding: 16 }}>
        <TimelineStep title="Đã gửi hồ sơ" detail={timeLabel} state="done" />
        <TimelineStep title="Đang xét duyệt" detail="Đang chờ xử lý · bản demo" state="current" />
        <TimelineStep title="Kích hoạt cửa hàng" detail="Bắt đầu đăng túi bất ngờ" state="future" last />
      </Card>

      <Text variant="caption" color={colors.textTertiary} center>
        Máy chủ đang lưu hồ sơ cửa hàng ở trạng thái chờ; chưa có công cụ quản trị để duyệt hồ sơ hoặc gửi thông báo.
      </Text>
    </Screen>
  );
}
