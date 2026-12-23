import { Alert, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Download, Trophy } from 'lucide-react-native';
import { Card, Row, Screen, Text, TopAppBar } from '@/components/ui';
import { useAuth } from '@/context/auth';
import { colors, radius } from '@/theme';

const bars = [19, 31, 24, 43, 53, 60];
const months = ['T6', 'T7', 'T8', 'T9', 'T10', 'T11'];
const certificates = [
  ['Chứng nhận 40 giờ tình nguyện', 'Cấp ngày 28/10/2026 · PDF'],
  ['Chứng nhận 20 giờ tình nguyện', 'Cấp ngày 15/08/2026 · PDF'],
];

export default function VolunteerHours() {
  const { user } = useAuth();
  const hours = user?.volunteerHours ?? 48.5;
  const progress = Math.min(hours / 50, 1);
  return <Screen header={<TopAppBar title="Giờ & chứng nhận" onBack={() => router.back()} />} scroll contentStyle={{ paddingTop: 4, paddingBottom: 24, gap: 14 }}>
    <Card style={{ backgroundColor: colors.accent50, borderColor: colors.accent50, gap: 10 }}>
      <Text variant="bodySMedium">Tổng giờ tình nguyện năm 2026</Text>
      <Text variant="h1" color={colors.accent500}>{hours.toLocaleString('vi-VN')} giờ</Text>
      <View style={{ height: 8, borderRadius: radius.pill, backgroundColor: colors.surface, overflow: 'hidden' }}><View style={{ width: `${progress * 100}%`, height: 8, backgroundColor: colors.accent500 }} /></View>
      <Text variant="caption" color={colors.textSecondary}>{hours >= 50 ? 'Bạn đã đạt mốc Chứng nhận 50 giờ' : `Còn ${Math.max(0, 50 - hours).toLocaleString('vi-VN')} giờ để nhận Chứng nhận 50 giờ`}</Text>
    </Card>
    <Card style={{ gap: 14 }}>
      <Text variant="bodySMedium">Giờ theo tháng</Text>
      <View style={{ height: 96, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        {bars.map((height, index) => <View key={months[index]} style={{ alignItems: 'center', gap: 5, width: 38 }}><View style={{ width: 34, height, borderRadius: 6, backgroundColor: index === bars.length - 1 ? colors.accent500 : colors.primary500 }} /><Text variant="caption" color={colors.textSecondary}>{months[index]}</Text></View>)}
      </View>
    </Card>
    <Text variant="h3">Chứng nhận của bạn</Text>
    {certificates.map(([title, detail]) => <Card key={title} style={{ padding: 12 }}><Row gap={10}>
      <View style={{ width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent50 }}><Trophy size={20} color={colors.accent500} /></View>
      <View style={{ flex: 1 }}><Text variant="captionMedium">{title}</Text><Text variant="caption" color={colors.textSecondary}>{detail}</Text></View>
      <Pressable onPress={() => Alert.alert('Chứng nhận PDF', 'Tệp chứng nhận sẽ sẵn sàng tải xuống khi được kết nối.') } accessibilityRole="button"><Row gap={4}><Download size={15} color={colors.primary500} /><Text variant="captionMedium" color={colors.primary500}>Tải về</Text></Row></Pressable>
    </Row></Card>)}
  </Screen>;
}
