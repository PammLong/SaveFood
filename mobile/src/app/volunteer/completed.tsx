import { useLocalSearchParams, router } from 'expo-router';
import { View } from 'react-native';
import { HeartHandshake, Leaf, Clock3, Award, Share2 } from 'lucide-react-native';
import { Button, Card, Row, Screen, Text } from '@/components/ui';
import { colors, radius } from '@/theme';

const metrics = [
  { icon: HeartHandshake, value: '18 suất', label: 'đã trao' },
  { icon: Leaf, value: '6 kg', label: 'đồ ăn được cứu' },
  { icon: Clock3, value: '+1,5 giờ', label: 'tình nguyện' },
  { icon: Award, value: '+100', label: 'điểm thưởng' },
];

export default function VolunteerCompleted() {
  const { meals = '18' } = useLocalSearchParams<{ taskId?: string; meals?: string }>();
  return (
    <Screen scroll contentStyle={{ paddingTop: 26, paddingBottom: 20, gap: 14 }}>
      <ViewHero />
      <Text variant="h2" center>Cảm ơn Bảo, nhiệm vụ hoàn thành!</Text>
      <Text variant="bodyS" color={colors.textSecondary} center>Tối nay có thêm {meals} người được ăn no nhờ bạn.</Text>
      <ViewMetrics />
      <Row gap={10} style={{ padding: 14, borderRadius: radius.md, backgroundColor: colors.primary50, alignItems: 'flex-start' }}>
        <Share2 size={19} color={colors.primary700} />
        <Text variant="caption" style={{ flex: 1 }}>Ảnh của bạn đã được gửi tới cửa hàng và những người đã quyên góp.</Text>
      </Row>
      <Button label="Xem nhiệm vụ khác" onPress={() => router.replace('/volunteer/tasks')} />
      <Button label="Về trang chủ" variant="secondary" onPress={() => router.replace('/volunteer/tasks')} />
    </Screen>
  );
}

function ViewHero() {
  return <View style={{ alignSelf: 'center', width: 132, height: 132, borderRadius: 66, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent50 }}><View style={{ width: 92, height: 92, borderRadius: 46, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface }}><HeartHandshake size={48} color={colors.accent500} /></View></View>;
}

function ViewMetrics() {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
    {metrics.map(({ icon: Icon, value, label }) => <Card key={label} style={{ width: '48%', minHeight: 72, padding: 10 }}><Row gap={8}><Icon size={18} color={colors.accent500} /><View style={{ flex: 1 }}><Text variant="bodySMedium" color={colors.accent500}>{value}</Text><Text variant="caption" color={colors.textSecondary}>{label}</Text></View></Row></Card>)}
  </View>;
}

